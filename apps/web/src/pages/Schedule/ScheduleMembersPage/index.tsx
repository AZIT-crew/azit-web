import { vars } from '@azit/design-system';
import { Header } from '@azit/design-system/header';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import {
  usePrefetchInfiniteQuery,
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useRef } from 'react';

import { scheduleQueries } from '@/features/Schedule/api/queries';
import {
  ScheduleParticipantListItem,
  ScheduleParticipantTitle,
} from '@/features/Schedule/ui';

import { userQueries } from '@/entities/User/api/queries';

import { useInfiniteScroll } from '@/shared/lib/useInfiniteScroll';
import { AsyncBoundary } from '@/shared/ui/async-boundary';
import { BackButton } from '@/shared/ui/button';
import { PageErrorFallback, QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';

import * as styles from './index.css';

interface ScheduleMembersPageProps {
  params: { id: number; crewId?: number };
}

export function ScheduleMembersPage({
  params: { id: scheduleId, crewId: requestedCrewId },
}: ScheduleMembersPageProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  return (
    <AppScreen backgroundColor={vars.colors.background_sub}>
      <AppLayout>
        <Header
          className={styles.headerSection}
          left={<BackButton />}
          center={<span>참여 멤버</span>}
        />
        <div className={styles.contentWrapper} ref={scrollRef}>
          <AsyncBoundary
            suspenseFallback={
              <p role="status" className={styles.status}>
                참여 멤버를 불러오는 중이에요
              </p>
            }
            errorFallback={({ reset }) => (
              <QueryErrorFallback
                message="참여 멤버를 불러오지 못했어요"
                onRetry={reset}
              />
            )}
          >
            <ScheduleMembersContent
              scheduleId={scheduleId}
              requestedCrewId={requestedCrewId}
              scrollRef={scrollRef}
            />
          </AsyncBoundary>
        </div>
      </AppLayout>
    </AppScreen>
  );
}

type ScrollRef = React.RefObject<HTMLDivElement | null>;

function ScheduleMembersContent({
  scheduleId,
  requestedCrewId,
  scrollRef,
}: {
  scheduleId: number;
  requestedCrewId?: number;
  scrollRef: ScrollRef;
}) {
  const { data: myCrews } = useSuspenseQuery(userQueries.myCrewsQuery());
  const crewId =
    myCrews.find(
      (c) =>
        c.memberStatus === 'JOINED' &&
        (!requestedCrewId || c.crewId === Number(requestedCrewId))
    )?.crewId ?? 0;

  if (crewId <= 0 || scheduleId <= 0) {
    return <PageErrorFallback message="일정 정보를 확인할 수 없어요" />;
  }
  return (
    <ScheduleParticipants
      crewId={crewId}
      scheduleId={scheduleId}
      scrollRef={scrollRef}
    />
  );
}

function ScheduleParticipants({
  crewId,
  scheduleId,
  scrollRef,
}: {
  crewId: number;
  scheduleId: number;
  scrollRef: ScrollRef;
}) {
  const participantsOptions = scheduleQueries.scheduleParticipantsQuery(
    crewId,
    scheduleId
  );
  // 상세와 참여자 목록을 병렬로 요청한다.
  usePrefetchInfiniteQuery(participantsOptions);
  const { data: detail } = useSuspenseQuery(
    scheduleQueries.scheduleDetailQuery(crewId, scheduleId)
  );
  const participantsQuery = useSuspenseInfiniteQuery(participantsOptions);

  const { bottomSentinelRef } = useInfiniteScroll({
    scrollRef,
    hasNextPage:
      participantsQuery.hasNextPage && !participantsQuery.isFetchNextPageError,
    isFetchingNextPage: participantsQuery.isFetchingNextPage,
    fetchNextPage: participantsQuery.fetchNextPage,
  });

  const members = participantsQuery.data.pages.flatMap(
    (page) => page.result?.content ?? []
  );

  return (
    <>
      <ScheduleParticipantTitle
        participantCount={detail.result.currentParticipants ?? 0}
        maxParticipants={detail.result.maxParticipants ?? 0}
      />
      <div className={styles.memberList}>
        {members.map((member) => (
          <ScheduleParticipantListItem
            key={member.memberId}
            participant={member}
            orientation="horizontal"
          />
        ))}
      </div>
      {participantsQuery.isFetchNextPageError ? (
        <QueryErrorFallback
          message="참여 멤버를 더 불러오지 못했어요"
          onRetry={() => {
            void participantsQuery.fetchNextPage();
          }}
          isRetrying={participantsQuery.isFetchingNextPage}
        />
      ) : participantsQuery.isFetchingNextPage ? (
        <p role="status" className={styles.status}>
          참여 멤버를 불러오는 중이에요
        </p>
      ) : members.length === 0 ? (
        <p className={styles.status}>참여 멤버가 없어요</p>
      ) : null}
      <div ref={bottomSentinelRef} aria-hidden />
    </>
  );
}
