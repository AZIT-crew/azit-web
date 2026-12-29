import { describe, expect, it } from 'vitest';

import { isScheduleNotificationEnabled } from './scheduleNotification';

describe('isScheduleNotificationEnabled', () => {
  it('기존 값 중 하나라도 켜져 있으면 켜짐이다', () => {
    const allEnabled = false;
    expect(
      isScheduleNotificationEnabled({
        allEnabled,
        regularRunEnabled: true,
        lightningRunEnabled: false,
      })
    ).toBe(true);
    expect(
      isScheduleNotificationEnabled({
        allEnabled,
        regularRunEnabled: false,
        lightningRunEnabled: false,
      })
    ).toBe(false);
  });

  it('기존 값이 응답에서 사라져도 allEnabled로 판단한다', () => {
    expect(isScheduleNotificationEnabled({ allEnabled: true })).toBe(true);
    expect(isScheduleNotificationEnabled({ allEnabled: false })).toBe(false);
  });
});
