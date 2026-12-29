import { Header } from '@azit/design-system/header';
import { CheckIcon, XIcon } from '@azit/design-system/icon';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import { useSuspenseQueries } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { ScheduleSectionLayout } from '@/widgets/ScheduleSectionLayout/ui';

import { AttendanceRecordList } from '@/features/Crew/ui';

import { userQueries } from '@/entities/User/api/queries';

import { formatDate } from '@/shared/lib/formatters';
import { useFlow } from '@/shared/lib/stackflow/useFlow';
import { useCalendar } from '@/shared/lib/useCalendar';
import { scrollContainer } from '@/shared/styles/container.css';
import { AsyncBoundary } from '@/shared/ui/async-boundary';
import { BackButton } from '@/shared/ui/button';
import { ScheduleCalendar } from '@/shared/ui/calendar/ui/ScheduleCalendar';
import { QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { PageLoader } from '@/shared/ui/loading/PageLoader';

import * as styles from './index.css';

export function CrewAttendancePage({ params }: { params?: { id?: string } }) {
  const { pop } = useFlow();
  const { viewDate, setViewDate } = useCalendar();
  const crewId = Number(params?.id) || 0;
  const yearMonth = formatDate(viewDate, 'YYYY-MM');

  const calendarProps = {
    explicitViewDate: viewDate,
    onChangeExplicitViewDate: setViewDate,
  };

  return (
    <AppScreen>
      <AppLayout>
        <Header
          sticky
          left={<BackButton onClick={() => pop()} />}
          center="출석 로그"
        />
        <section className={scrollContainer}>
          {crewId > 0 ? (
            <AsyncBoundary
              key={yearMonth}
              suspenseFallback={
                <AttendanceLayout
                  calendar={
                    <ScheduleCalendar scheduleData={[]} {...calendarProps} />
                  }
                  content={<PageLoader />}
                />
              }
              errorFallback={({ reset }) => (
                <AttendanceLayout
                  calendar={
                    <ScheduleCalendar scheduleData={[]} {...calendarProps} />
                  }
                  content={
                    <QueryErrorFallback
                      message="출석 기록을 불러오지 못했어요"
                      onRetry={reset}
                    />
                  }
                />
              )}
            >
              <AttendanceContent
                crewId={crewId}
                yearMonth={yearMonth}
                calendarProps={calendarProps}
              />
            </AsyncBoundary>
          ) : (
            <AttendanceLayout
              calendar={
                <ScheduleCalendar scheduleData={[]} {...calendarProps} />
              }
              content={<AttendanceRecordList records={[]} />}
            />
          )}
        </section>
      </AppLayout>
    </AppScreen>
  );
}

function AttendanceLayout({
  calendar,
  stats,
  content,
}: {
  calendar: ReactNode;
  stats?: ReactNode;
  content: ReactNode;
}) {
  return (
    <ScheduleSectionLayout
      topSection={
        <>
          {calendar}
          {stats}
        </>
      }
      scheduleContent={content}
    />
  );
}

function AttendanceContent({
  crewId,
  yearMonth,
  calendarProps,
}: {
  crewId: number;
  yearMonth: string;
  calendarProps: Omit<
    React.ComponentProps<typeof ScheduleCalendar>,
    'scheduleData'
  >;
}) {
  const [{ data: calendarData }, { data: attendance }] = useSuspenseQueries({
    queries: [
      userQueries.getMyAttendanceCalendarQuery({ yearMonth, crewId }),
      userQueries.getMyAttendanceQuery({ yearMonth, crewId }),
    ],
  });

  const logs = attendance?.attendanceLogs ?? [];
  const attendedCount = logs.filter((log) => log.status === 'ATTENDED').length;
  const absentCount = logs.filter((log) => log.status === 'ABSENT').length;

  return (
    <AttendanceLayout
      calendar={
        <ScheduleCalendar
          scheduleData={calendarData ?? []}
          {...calendarProps}
        />
      }
      stats={
        <div className={styles.statsCardWrapper}>
          <div className={styles.statsCard}>
            <div className={styles.statItem}>
              <CheckIcon size={24} color="primary" />
              <span className={styles.statLabel}>출석</span>
              <span className={styles.statValue}>{attendedCount}회</span>
            </div>
            <div className={styles.statItem}>
              <XIcon size={24} style={{ color: styles.xIconColor }} />
              <span className={styles.statLabel}>결석</span>
              <span className={styles.statValue}>{absentCount}회</span>
            </div>
          </div>
        </div>
      }
      content={<AttendanceRecordList records={logs} />}
    />
  );
}
