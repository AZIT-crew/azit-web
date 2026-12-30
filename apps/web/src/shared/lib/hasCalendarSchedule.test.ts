import { describe, expect, it } from 'vitest';

import { hasCalendarSchedule } from './hasCalendarSchedule';

const date = '2027-01-03';

describe('hasCalendarSchedule', () => {
  it('기존 값만 오면 둘 중 하나라도 있을 때 일정이 있다고 본다', () => {
    expect(
      hasCalendarSchedule({ date, hasRegular: true, hasLightning: false })
    ).toBe(true);
    expect(
      hasCalendarSchedule({ date, hasRegular: false, hasLightning: true })
    ).toBe(true);
    expect(
      hasCalendarSchedule({ date, hasRegular: false, hasLightning: false })
    ).toBe(false);
  });

  it('종류가 없는 모임은 hasSchedule로 알아본다', () => {
    expect(
      hasCalendarSchedule({
        date,
        hasSchedule: true,
        hasRegular: false,
        hasLightning: false,
      })
    ).toBe(true);
  });

  it('기존 값이 응답에서 사라져도 hasSchedule만으로 판단한다', () => {
    expect(hasCalendarSchedule({ date, hasSchedule: true })).toBe(true);
    expect(hasCalendarSchedule({ date, hasSchedule: false })).toBe(false);
  });

  it('해당 날짜의 데이터가 없으면 일정이 없다', () => {
    expect(hasCalendarSchedule(undefined)).toBe(false);
  });
});
