import type { Page } from 'playwright';

import { measureElement, type Measured } from './measure.ts';
import type { Check, Scenario } from './types.ts';

export type Status = 'pass' | 'fail' | 'error';

export interface CheckResult {
  check: Check;
  actual: number | string | null;
  diff: number | null;
  status: Status;
  error?: string;
}

const round = (n: number) => Math.round(n * 10) / 10;

const styleTargets = (checks: Check[]): Map<string, string[]> => {
  const map = new Map<string, string[]>();
  for (const c of checks) {
    if (c.type !== 'style') continue;
    map.set(c.target, [...(map.get(c.target) ?? []), c.property]);
  }
  return map;
};

/**
 * 시나리오의 모든 검사를 실행해요.
 * 요소를 못 찾은 검사는 다른 검사를 막지 않도록 error로 남기고 계속 진행해요.
 */
export const runChecks = async (
  page: Page,
  scenario: Scenario
): Promise<CheckResult[]> => {
  const props = styleTargets(scenario.checks);
  const cache = new Map<string, Measured | Error>();

  const get = async (key: string): Promise<Measured> => {
    if (!cache.has(key)) {
      const spec = scenario.elements[key];
      if (!spec) {
        cache.set(key, new Error(`elements에 "${key}"가 정의돼 있지 않아요.`));
      } else {
        try {
          cache.set(
            key,
            await measureElement(page, spec, props.get(key) ?? [])
          );
        } catch (e) {
          cache.set(key, e instanceof Error ? e : new Error(String(e)));
        }
      }
    }
    const hit = cache.get(key)!;
    if (hit instanceof Error) throw hit;
    return hit;
  };

  const results: CheckResult[] = [];
  for (const check of scenario.checks) {
    const tolerance = check.tolerance ?? 1;
    try {
      if (check.type === 'gap') {
        const from = await get(check.from);
        const to = await get(check.to);
        const actual = round(to.top - from.bottom);
        const diff = round(actual - check.expected);
        results.push({
          check,
          actual,
          diff,
          status: Math.abs(diff) <= tolerance ? 'pass' : 'fail',
        });
      } else {
        const target = await get(check.target);
        const raw = target.styles[check.property] ?? '';
        if (typeof check.expected === 'number') {
          const actual = round(parseFloat(raw));
          const diff = round(actual - check.expected);
          results.push({
            check,
            actual,
            diff,
            status:
              !Number.isNaN(actual) && Math.abs(diff) <= tolerance
                ? 'pass'
                : 'fail',
          });
        } else {
          const actual = raw.trim();
          results.push({
            check,
            actual,
            diff: null,
            status: actual === check.expected ? 'pass' : 'fail',
          });
        }
      }
    } catch (e) {
      results.push({
        check,
        actual: null,
        diff: null,
        status: 'error',
        error: e instanceof Error ? e.message : String(e),
      });
    }
  }
  return results;
};
