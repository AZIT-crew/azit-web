import type { RequiredDeep } from 'type-fest';

import type { components, operations } from '@/shared/api/apiTypes';
import type { ScheduleCalendarItem } from '@/shared/types/schedule';

export type CrewScheduleListResponse = Omit<
  components['schemas']['CrewScheduleListResponse'],
  'runType' | 'distance' | 'pace'
>;
export type CrewScheduleListRequest = NonNullable<
  operations['getCrewSchedules']['parameters']['query']
>;

export type CrewScheduleDetailResponse = Omit<
  RequiredDeep<components['schemas']['CrewScheduleDetailResponse']>,
  'creatorNickname'
> & {
  creatorNickname: string | null;
};

export type CrewScheduleCalendarResponse = ScheduleCalendarItem[];
export type CrewScheduleCalendarRequest = NonNullable<
  operations['getMonthlySchedulesForCalendar']['parameters']['query']
>;

export type CreateScheduleRequest =
  components['schemas']['CreateScheduleRequest'];
export type UpdateScheduleRequest =
  components['schemas']['UpdateScheduleRequest'];
export type ScheduleParticipantsResponse = RequiredDeep<
  components['schemas']['SliceResponseParticipantResponse']
>;
export type ScheduleParticipantsRequest =
  components['schemas']['CursorPageQuery'];

export type ScheduleCheckInRequest = components['schemas']['CheckInRequest'];

type CheckInStatus = RequiredDeep<
  components['schemas']['CheckInStatusResponse']
>;
export type ScheduleCheckInStatusResponse = Omit<
  CheckInStatus,
  'todayScheduleInfo'
> & {
  todayScheduleInfo: Omit<CheckInStatus['todayScheduleInfo'], 'runType'>;
};
