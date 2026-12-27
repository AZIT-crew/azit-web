import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright';

import { runChecks } from './compare.ts';
import {
  checkReusableBuild,
  describeFingerprint,
  getFingerprint,
  saveBuildInfo,
} from './fingerprint.ts';
import { runPreflight } from './preflight.ts';
import { renderMarkdown, summarize } from './report.ts';
import { buildMockApp, startPreview } from './server.ts';
import type { Scenario } from './types.ts';

const PKG_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = resolve(PKG_DIR, '../..');
const SCENARIO_DIR = join(PKG_DIR, 'scenarios');
const BUILD_DIR = join(PKG_DIR, '.cache/web-mock');
/** 빌드 폴더는 매번 비우므로 기록은 바깥에 둬요. */
const BUILD_INFO = join(PKG_DIR, '.cache/web-mock.build.json');

/** 시안 프레임과 같은 크기예요. 창 크기에 맡기지 않고 고정해요. */
const VIEWPORT = { width: 375, height: 812 };

const USAGE = `사용법: pnpm --filter @azit/design-qa qa <시나리오> [옵션]

옵션
  --label <이름>     결과 폴더 이름 (기본: current). 예: before, after
  --skip-build       직전 mock 빌드를 다시 써요
  --allow-behind     기준 브랜치보다 뒤처져 있어도 진행해요
  --base <ref>       최신 여부를 비교할 기준 (기본: origin/develop)
  --port <번호>      preview 서버 포트 (기본: 4399)

시나리오: ${listScenarios().join(', ')}`;

function listScenarios(): string[] {
  return readdirSync(SCENARIO_DIR)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => f.replace(/\.ts$/, ''));
}

const main = async (): Promise<number> => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      label: { type: 'string', default: 'current' },
      'skip-build': { type: 'boolean', default: false },
      'allow-behind': { type: 'boolean', default: false },
      base: { type: 'string', default: 'origin/develop' },
      port: { type: 'string', default: '4399' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });

  const name = positionals[0];
  if (values.help || !name) {
    console.log(USAGE);
    return name ? 0 : 2;
  }
  if (!listScenarios().includes(name)) {
    console.error(`시나리오 "${name}"가 없어요.\n\n${USAGE}`);
    return 2;
  }

  const scenario: Scenario = (await import(join(SCENARIO_DIR, `${name}.ts`)))
    .default;

  console.log('0. 시작 전 점검');
  const preflight = runPreflight(
    REPO_ROOT,
    values.base,
    values['allow-behind']
  );
  preflight.lines.forEach((l) => console.log(`   ${l}`));
  if (!preflight.ok) return 2;

  const fingerprint = getFingerprint(REPO_ROOT);
  if (values['skip-build']) {
    const mismatch = checkReusableBuild(BUILD_INFO, fingerprint);
    if (mismatch) {
      console.error(
        `   ❌ ${mismatch} 다른 코드로 만든 빌드라 재사용하지 않아요. --skip-build 없이 다시 실행해 주세요.`
      );
      return 2;
    }
    console.log('1. mock 빌드 재사용 (코드가 같아요)');
  } else {
    console.log('1. mock 빌드');
    buildMockApp(
      REPO_ROOT,
      BUILD_DIR,
      preflight.needsApiUrlFallback
        ? `http://localhost:${values.port}/api/v1`
        : undefined
    );
    saveBuildInfo(BUILD_INFO, fingerprint);
  }

  console.log('2. 화면 렌더링');
  const server = await startPreview(REPO_ROOT, BUILD_DIR, Number(values.port));
  const browser = await chromium
    .launch({ channel: 'chrome' })
    .catch(() => chromium.launch());

  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      locale: 'ko-KR',
    });
    const page = await context.newPage();
    const outDir = join(PKG_DIR, 'reports', scenario.name, values.label);
    mkdirSync(outDir, { recursive: true });

    await page.goto(server.url + scenario.route);
    try {
      await page
        .getByText(scenario.readyText, { exact: true })
        .first()
        .waitFor({ timeout: 30_000 });
    } catch {
      const shot = join(outDir, 'not-ready.png');
      await page.screenshot({ path: shot, fullPage: true });
      console.error(
        `   ❌ "${scenario.readyText}"가 30초 안에 보이지 않았어요. 현재 URL: ${page.url()}\n   스크린샷: ${shot}`
      );
      return 2;
    }
    if (scenario.setup) await scenario.setup(page);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);

    console.log('3. 측정과 비교');
    const results = await runChecks(page, scenario);

    await page.screenshot({
      path: join(outDir, 'screenshot.png'),
      fullPage: true,
    });

    // 커밋되지 않은 앱 코드 변경으로 잰 결과라면 리포트에 밝혀서, 커밋 해시만 보고 재현하려다 어긋나지 않게 해요
    const commit = describeFingerprint(fingerprint);
    const meta = {
      label: values.label,
      commit,
      viewport: `${VIEWPORT.width}×${VIEWPORT.height} @2x`,
      date: new Date().toISOString(),
    };
    writeFileSync(
      join(outDir, 'report.md'),
      renderMarkdown(scenario, results, meta)
    );
    writeFileSync(
      join(outDir, 'result.json'),
      JSON.stringify({ scenario: scenario.name, meta, results }, null, 2)
    );

    const s = summarize(results);
    for (const r of results) {
      const icon =
        r.status === 'pass' ? '✅' : r.status === 'fail' ? '❌' : '⚠️';
      const detail =
        r.status === 'error'
          ? r.error
          : `시안 ${r.check.expected} / 실측 ${r.actual}`;
      console.log(
        `   ${icon} [${r.check.category}] ${r.check.name}: ${detail}`
      );
    }
    console.log(
      `\n고칠 차이 ${s.localFailures}개, 넘길 차이 ${s.handedOff}개, 측정 오류 ${s.errors}개`
    );
    console.log(`리포트: ${join(outDir, 'report.md')}`);

    return s.localFailures > 0 || s.errors > 0 ? 1 : 0;
  } finally {
    await browser.close();
    server.stop();
  }
};

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e);
    process.exit(2);
  }
);
