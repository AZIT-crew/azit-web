import type { ScheduleCalendarItem } from '@/shared/types/schedule';

// 서버가 hasSchedule로 바뀌는 동안 기존 값(hasRegular·hasLightning)도 함께 읽는다.
export const hasCalendarSchedule = (item?: ScheduleCalendarItem): boolean =>
  item?.hasSchedule ?? Boolean(item?.hasRegular || item?.hasLightning);
