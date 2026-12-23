import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const CODE_PATHS = ['apps', 'packages'];

const git = (cwd: string, args: string[]): string =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).trim();

export interface CodeFingerprint {
  commit: string;
  /** 커밋되지 않은 앱 코드 변경이 있는지 */
  dirty: boolean;
  /** HEAD + 작업 중 변경 내용을 합친 해시. 같으면 같은 코드로 빌드한 것 */
  hash: string;
}

/** 지금 작업 트리의 앱 코드가 어떤 상태인지 나타내요. */
export const getFingerprint = (repoRoot: string): CodeFingerprint => {
  const commit = git(repoRoot, ['rev-parse', '--short', 'HEAD']);
  const status = git(repoRoot, ['status', '--porcelain', '--', ...CODE_PATHS]);
  const diff = git(repoRoot, ['diff', 'HEAD', '--', ...CODE_PATHS]);
  const hash = createHash('sha1')
    .update(commit)
    .update(status)
    .update(diff)
    .digest('hex')
    .slice(0, 12);
  return { commit, dirty: status.length > 0, hash };
};

export const describeFingerprint = (fp: CodeFingerprint): string =>
  fp.dirty ? `${fp.commit} + 커밋되지 않은 변경 포함 (${fp.hash})` : fp.commit;

export const saveBuildInfo = (path: string, fp: CodeFingerprint): void =>
  writeFileSync(path, JSON.stringify(fp, null, 2));

/**
 * --skip-build로 다시 쓰려는 빌드가 지금 코드와 같은지 확인해요.
 * 다른 코드로 만든 빌드를 재사용하면 수정 전 결과가 수정 후 값으로 덮어써지는 일이 생겨요.
 */
export const checkReusableBuild = (
  path: string,
  current: CodeFingerprint
): string | null => {
  if (!existsSync(path)) return '직전 빌드 기록이 없어요.';
  const saved = JSON.parse(readFileSync(path, 'utf8')) as CodeFingerprint;
  if (saved.hash !== current.hash) {
    return `직전 빌드는 ${describeFingerprint(saved)} 코드로 만들었는데, 지금 코드는 ${describeFingerprint(current)}예요.`;
  }
  return null;
};
