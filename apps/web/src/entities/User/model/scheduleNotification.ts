import type { CrewNotificationSetting } from './user.model';

// 서버가 allEnabled 하나로 합쳐지기 전까지는 기존 값 중 하나라도 켜져 있으면 켜짐으로 본다.
export const isScheduleNotificationEnabled = (
  setting: Pick<CrewNotificationSetting, 'allEnabled'> &
    Partial<
      Pick<CrewNotificationSetting, 'regularRunEnabled' | 'lightningRunEnabled'>
    >
): boolean =>
  Boolean(
    setting.allEnabled ||
    setting.regularRunEnabled ||
    setting.lightningRunEnabled
  );
