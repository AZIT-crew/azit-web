import { Chip } from '@azit/design-system/chip';

import * as styles from '@/features/Schedule/styles/ScheduleDetailHeaderSection.css';

import type { MemberRole } from '@/entities/User/model';
import { RoundProfileImage } from '@/entities/User/ui/RoundProfileImage';

import {
  MEMBER_ROLE_LABEL,
  ROLE_CHIP_TYPE_MAP,
} from '@/shared/constants/member-role';
interface ScheduleDetailHeaderSectionProps {
  title: string;
  creatorName: string | null;
  creatorProfileImageUrl: string;
  creatorRole: MemberRole;
}

export function ScheduleDetailHeaderSection({
  title,
  creatorName,
  creatorProfileImageUrl,
  creatorRole,
}: ScheduleDetailHeaderSectionProps) {
  const name = creatorName ?? '알수 없는 사용자';

  return (
    <div className={styles.section}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.leaderRow}>
        <RoundProfileImage src={creatorProfileImageUrl} alt={name} size={36} />
        <div className={styles.creatorInfo}>
          <span className={styles.creatorName}>{name}</span>
          <Chip type={ROLE_CHIP_TYPE_MAP[creatorRole]}>
            {MEMBER_ROLE_LABEL[creatorRole]}
          </Chip>
        </div>
      </div>
    </div>
  );
}
