import { Button } from '@azit/design-system/button';
import { WheelPicker } from '@azit/design-system/wheel-picker';

import type { ScheduleFormValues } from '@/widgets/ScheduleForm/model/scheduleForm';
import { useScheduleForm } from '@/widgets/ScheduleForm/model/useScheduleForm';
import * as styles from '@/widgets/ScheduleForm/styles/ScheduleForm.css';
import { ScheduleFormDateTimeSection } from '@/widgets/ScheduleForm/ui/ScheduleFormDateTimeSection';
import { ScheduleFormDetailSection } from '@/widgets/ScheduleForm/ui/ScheduleFormDetailSection';
import { ScheduleFormLocationSection } from '@/widgets/ScheduleForm/ui/ScheduleFormLocationSection';
import { ScheduleFormParticipantsSection } from '@/widgets/ScheduleForm/ui/ScheduleFormParticipantsSection';
import { ScheduleFormTopSection } from '@/widgets/ScheduleForm/ui/ScheduleFormTopSection';

import { BottomSheet } from '@/shared/ui/bottom-sheet';
import { ScheduleCalendar } from '@/shared/ui/calendar/ui/ScheduleCalendar';

const amPmItems = [
  { label: '오전', value: 'AM' },
  { label: '오후', value: 'PM' },
];

const hourItems = Array.from({ length: 12 }, (_, i) => ({
  label: String(i + 1).padStart(2, '0'),
  value: i + 1,
}));

const minuteItems = Array.from({ length: 60 }, (_, i) => ({
  label: String(i).padStart(2, '0'),
  value: i,
}));

export interface ScheduleFormProps {
  formId: string;
  values: ScheduleFormValues;
  onValuesChange: (values: ScheduleFormValues) => void;
  onMapSearchClick?: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ScheduleForm({
  formId,
  values,
  onValuesChange,
  onMapSearchClick,
  onSubmit,
}: ScheduleFormProps) {
  const {
    isCalendarOpen,
    isTimePickerOpen,
    handleCalendarOpen,
    handleCalendarClose,
    handleTimePickerClose,
    openSection,
    toggleDatetime,
    toggleLocation,
    toggleParticipants,
    toggleDetail,
    hasParticipantsError,
    pendingAmPm,
    setPendingAmPm,
    pendingHour,
    setPendingHour,
    pendingMinute,
    setPendingMinute,
    handleTitleChange,
    addSupply,
    updateSupply,
    removeSupply,
    openTimePicker,
    handleTimeConfirm,
    handleDateChange,
    handleDescriptionChange,
    handleParticipantsChange,
    dateDisplay,
    timeDisplay,
    isDateTimeFilled,
    isLocationFilled,
    isParticipantsFilled,
    isDetailFilled,
  } = useScheduleForm(values, onValuesChange);

  return (
    <form
      id={formId}
      className={styles.form}
      onSubmit={onSubmit}
      autoComplete="off"
    >
      <ScheduleFormTopSection
        title={values.title}
        onTitleChange={handleTitleChange}
      />

      <div className={styles.accordionGroup}>
        <ScheduleFormDateTimeSection
          dateDisplay={dateDisplay}
          timeDisplay={timeDisplay}
          isDateTimeFilled={isDateTimeFilled}
          open={openSection === 'datetime'}
          onToggle={toggleDatetime}
          onDateClick={handleCalendarOpen}
          onTimeClick={openTimePicker}
        />

        <div className={styles.accordionDivider} />

        <ScheduleFormLocationSection
          locationName={values.locationName}
          detailedLocation={values.detailedLocation}
          isLocationFilled={isLocationFilled}
          open={openSection === 'location'}
          onToggle={toggleLocation}
          onMapSearchClick={onMapSearchClick}
        />

        <div className={styles.accordionDivider} />

        <ScheduleFormParticipantsSection
          maxParticipants={values.maxParticipants}
          hasParticipantsError={hasParticipantsError}
          isParticipantsFilled={isParticipantsFilled}
          open={openSection === 'participants'}
          onToggle={toggleParticipants}
          onParticipantsChange={handleParticipantsChange}
        />

        <div className={styles.accordionDivider} />

        <ScheduleFormDetailSection
          description={values.description}
          supplies={values.supplies}
          isDetailFilled={isDetailFilled}
          open={openSection === 'detail'}
          onToggle={toggleDetail}
          onDescriptionChange={handleDescriptionChange}
          onAddSupply={addSupply}
          onUpdateSupply={updateSupply}
          onRemoveSupply={removeSupply}
        />
      </div>

      <BottomSheet
        isOpen={isCalendarOpen}
        onClose={handleCalendarClose}
        onOutsideClick={handleCalendarClose}
        contentClassName={styles.bottomSheetContent}
      >
        <ScheduleCalendar
          isPastDateDisabled
          value={values.date ? new Date(values.date + 'T00:00:00') : new Date()}
          onChange={handleDateChange}
        />
      </BottomSheet>

      <BottomSheet
        isOpen={isTimePickerOpen}
        onClose={handleTimePickerClose}
        onOutsideClick={handleTimePickerClose}
      >
        <div className={styles.timePickerRow}>
          <div className={styles.timePickerColumn}>
            <WheelPicker
              items={amPmItems}
              value={pendingAmPm}
              onChange={(v) => setPendingAmPm(v as 'AM' | 'PM')}
            />
          </div>
          <div className={styles.timePickerColumn}>
            <WheelPicker
              items={hourItems}
              value={pendingHour}
              onChange={(v) => setPendingHour(v as number)}
            />
          </div>
          <div className={styles.timePickerColumn}>
            <WheelPicker
              items={minuteItems}
              value={pendingMinute}
              onChange={(v) => setPendingMinute(v as number)}
            />
          </div>
        </div>
        <div className={styles.timePickerFooter}>
          <Button
            type="button"
            size="large"
            state="active"
            onClick={() =>
              handleTimeConfirm(pendingAmPm, pendingHour, pendingMinute)
            }
          >
            다음
          </Button>
        </div>
      </BottomSheet>
    </form>
  );
}
