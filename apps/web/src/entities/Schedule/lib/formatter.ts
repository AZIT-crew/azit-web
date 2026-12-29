import dayjs from 'dayjs';
import 'dayjs/locale/ko';

export const formatMeetTime = (meetingAt: string) => {
  const d = dayjs(meetingAt);

  if (!d.isValid()) {
    return { date: '', time: '' };
  }

  return {
    date: d.locale('ko').format('YYYY.M.D(ddd)'),
    time: d.locale('ko').format('A h:mm'),
  };
};

export const formatMeetingListDate = (meetingAt?: string) => {
  if (!meetingAt) return { month: '', day: '', time: '' };

  const d = dayjs(meetingAt);

  if (!d.isValid()) {
    return { month: '', day: '', time: '' };
  }

  return {
    month: `${d.month() + 1}월`,
    day: `${d.date()}일`,
    time: d.locale('ko').format('A h:mm'),
  };
};
