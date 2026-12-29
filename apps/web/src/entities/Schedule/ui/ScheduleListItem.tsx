import { ClockIcon, MarkerPinIcon, UsersIcon } from '@azit/design-system/icon';

import { formatMeetingListDate } from '@/entities/Schedule/lib/formatter';
import type { ScheduleListItem as ScheduleListItemType } from '@/entities/Schedule/model/schedule.types';
import * as styles from '@/entities/Schedule/styles/ScheduleListItem.css.ts';

interface ScheduleListItemProps {
  item: ScheduleListItemType;
  handleClick: () => void;
}

export function ScheduleListItem({ item, handleClick }: ScheduleListItemProps) {
  const { month, day, time } = formatMeetingListDate(item.meetingAt);

  const current = item.currentParticipants ?? 0;
  const max = item.maxParticipants ?? 0;

  return (
    <div
      className={styles.itemContainer}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <div className={styles.dateContainer}>
        <p className={styles.month}>{month}</p>
        <p className={styles.day}>{day}</p>
      </div>
      <div className={styles.contentContainer}>
        <p className={styles.title}>{item.title ?? ''}</p>
        <div className={styles.detailsContainer}>
          <div className={styles.detailItem}>
            <ClockIcon size={16} color="secondary" />
            <span className={styles.detailText}>{time}</span>
          </div>
          <div className={styles.detailItem}>
            <MarkerPinIcon size={16} color="secondary" />
            <span className={styles.detailText}>{item.placeName ?? ''}</span>
          </div>
          <div className={styles.detailItem}>
            <UsersIcon size={16} color="secondary" />
            <span className={styles.detailText}>
              {current}/{max}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
