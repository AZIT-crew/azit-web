import type { CheckResult } from './compare.ts';
import type { CheckCategory, Scenario } from './types.ts';

const CATEGORY_TITLE: Record<CheckCategory, string> = {
  local: '이 화면에서 고칠 차이 (local)',
  token: '디자인 토큰 차이, 이슈로 넘김 (token)',
  component: '공용 컴포넌트 차이, 이슈로 넘김 (component)',
  decision: '사람이 결정할 차이 (decision)',
};

const STATUS_ICON = { pass: '✅', fail: '❌', error: '⚠️' } as const;

const fmt = (v: number | string | null): string =>
  v === null ? '-' : typeof v === 'number' ? `${v}` : `\`${v}\``;

export interface Summary {
  localFailures: number;
  errors: number;
  handedOff: number;
  total: number;
}

export const summarize = (results: CheckResult[]): Summary => ({
  localFailures: results.filter(
    (r) => r.check.category === 'local' && r.status === 'fail'
  ).length,
  errors: results.filter((r) => r.status === 'error').length,
  handedOff: results.filter(
    (r) => r.check.category !== 'local' && r.status === 'fail'
  ).length,
  total: results.length,
});

export const renderMarkdown = (
  scenario: Scenario,
  results: CheckResult[],
  meta: { label: string; commit: string; viewport: string; date: string }
): string => {
  const s = summarize(results);
  const lines: string[] = [
    `# 디자인 검증: ${scenario.name}`,
    '',
    `- 설명: ${scenario.description}`,
    `- Figma: \`${scenario.figma.fileKey}\` 노드 \`${scenario.figma.nodeId}\``,
    `- 경로: \`${scenario.route}\` (mock 빌드)`,
    `- 커밋: \`${meta.commit}\` (${meta.label})`,
    `- viewport: ${meta.viewport}`,
    `- 실행: ${meta.date}`,
    '',
    `**결과**: 검사 ${s.total}개 중 고칠 차이 ${s.localFailures}개, 넘길 차이 ${s.handedOff}개, 측정 오류 ${s.errors}개`,
    '',
  ];

  for (const category of Object.keys(CATEGORY_TITLE) as CheckCategory[]) {
    const rows = results.filter((r) => r.check.category === category);
    if (rows.length === 0) continue;
    lines.push(`## ${CATEGORY_TITLE[category]}`, '');
    lines.push('| 결과 | 항목 | 시안 | 실측 | 차이 | 근거 |');
    lines.push('| --- | --- | --- | --- | --- | --- |');
    for (const r of rows) {
      const note = r.error ? `측정 오류: ${r.error}` : (r.check.note ?? '');
      lines.push(
        `| ${STATUS_ICON[r.status]} | ${r.check.name} | ${fmt(r.check.expected)} | ${fmt(r.actual)} | ${r.diff === null ? '-' : r.diff > 0 ? `+${r.diff}` : r.diff} | ${note.replace(/\|/g, '\\|')} |`
      );
    }
    lines.push('');
  }

  lines.push('![screenshot](./screenshot.png)', '');
  return lines.join('\n');
};
