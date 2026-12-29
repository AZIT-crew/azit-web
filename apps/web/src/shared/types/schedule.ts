import type { components } from '@/shared/api/apiTypes';

export type RunType =
  components['schemas']['CrewScheduleListResponse']['runType'];

// hasSchedule은 서버에 추가될 값이라 아직 apiTypes에 없다.
export type ScheduleCalendarItem =
  components['schemas']['CrewScheduleMonthlyListResponse'] & {
    hasSchedule?: boolean;
  };
