import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface PreflightResult {
  ok: boolean;
  lines: string[];
  /** apps/web의 env 파일에 VITE_API_URL이 없어 대체 주소로 빌드해야 하는지 */
  needsApiUrlFallback: boolean;
}

const ENV_FILES = [
  '.env',
  '.env.local',
  '.env.development',
  '.env.development.local',
];

const hasApiUrl = (webDir: string): boolean =>
  ENV_FILES.some((f) => {
    const path = join(webDir, f);
    return (
      existsSync(path) &&
      /^\s*VITE_API_URL\s*=\s*\S+/m.test(readFileSync(path, 'utf8'))
    );
  });

const git = (cwd: string, args: string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

/**
 * 측정 전에 환경이 믿을 만한지 확인해요.
 * 지난 수동 검증에서 로컬 main이 develop보다 68커밋 뒤처진 걸 모르고 시작한 일이 있어서,
 * 기준 브랜치보다 뒤처져 있으면 멈춰요.
 */
export const runPreflight = (
  repoRoot: string,
  baseRef: string,
  allowBehind: boolean
): PreflightResult => {
  const lines: string[] = [];
  let ok = true;

  try {
    git(repoRoot, ['rev-parse', '--verify', '--quiet', baseRef]);
    const behind = Number(
      git(repoRoot, ['rev-list', '--count', `HEAD..${baseRef}`])
    );
    const branch = git(repoRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
    if (behind > 0) {
      lines.push(
        `${allowBehind ? '⚠️' : '❌'} ${branch} 브랜치가 ${baseRef}보다 ${behind}커밋 뒤처져 있어요. ` +
          `최신 코드가 아니면 이미 고쳐진 차이를 다시 잡을 수 있어요. (무시하려면 --allow-behind)`
      );
      if (!allowBehind) ok = false;
    } else {
      lines.push(`✅ ${branch} 브랜치가 ${baseRef}를 포함해요.`);
    }
  } catch {
    lines.push(
      `⚠️ ${baseRef}를 찾지 못해 브랜치 최신 여부를 확인하지 못했어요. git fetch 후 다시 실행해 주세요.`
    );
  }

  if (!existsSync(join(repoRoot, 'apps/web/node_modules'))) {
    lines.push(
      '❌ apps/web 의존성이 없어요. pnpm install을 먼저 실행해 주세요.'
    );
    ok = false;
  } else {
    lines.push('✅ apps/web 의존성이 설치돼 있어요.');
  }

  if (!existsSync(join(repoRoot, 'apps/web/public/mockServiceWorker.js'))) {
    lines.push(
      '❌ MSW 서비스 워커가 없어요. mock 없이는 인증 단계에서 로그인 화면으로 넘어가요.'
    );
    ok = false;
  } else {
    lines.push('✅ MSW mock을 쓸 수 있어요.');
  }

  // .env는 git에 없어서 새 worktree나 CI에서는 비어 있어요.
  // API 주소가 비면 요청이 상대 경로로 나가 MSW 핸들러와 맞지 않아 인증 단계에서 멈춰요.
  const needsApiUrlFallback = !hasApiUrl(join(repoRoot, 'apps/web'));
  lines.push(
    needsApiUrlFallback
      ? '⚠️ apps/web env 파일에 VITE_API_URL이 없어요. 대체 주소로 빌드하고 요청은 MSW가 모두 가로채요. 지도, 이미지처럼 다른 env 값이 필요한 화면은 실제와 다를 수 있어요.'
      : '✅ VITE_API_URL이 설정돼 있어요.'
  );

  return { ok, lines, needsApiUrlFallback };
};
