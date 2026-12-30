import { Input } from '@azit/design-system/input';
import { memo } from 'react';

import { TITLE_MAX_LENGTH } from '@/widgets/ScheduleForm/model/scheduleForm';
import * as styles from '@/widgets/ScheduleForm/styles/ScheduleForm.css';

export interface ScheduleFormTopSectionProps {
  title: string;
  onTitleChange: (value: string) => void;
}

export const ScheduleFormTopSection = memo(function ScheduleFormTopSection({
  title,
  onTitleChange,
}: ScheduleFormTopSectionProps) {
  return (
    <div className={styles.topGroup}>
      <div className={styles.verticalSection}>
        <label className={styles.label} htmlFor="schedule-title">
          모임 이름
        </label>
        <Input
          id="schedule-title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="모임 이름을 입력해주세요"
          maxLength={TITLE_MAX_LENGTH}
          onRemove={() => onTitleChange('')}
        >
          <Input.Description right={`${title.length}/${TITLE_MAX_LENGTH}`} />
        </Input>
      </div>
    </div>
  );
});
