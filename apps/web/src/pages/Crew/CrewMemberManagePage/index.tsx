import { vars } from '@azit/design-system';
import { Header } from '@azit/design-system/header';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { crewQueries } from '@/features/Crew/api/queries';
import { useCrewMembers } from '@/features/Crew/model/useCrewMembers';
import {
  MemberList,
  MemberManagementTab,
  RequestList,
  RequestListEmpty,
} from '@/features/Crew/ui';

import { userQueries } from '@/entities/User/api/queries';

import { MEMBER_ROLE } from '@/shared/constants/member-role';
import { useInfiniteScroll } from '@/shared/lib/useInfiniteScroll';
import { usePullToRefresh } from '@/shared/lib/usePullToRefresh';
import { AsyncBoundary } from '@/shared/ui/async-boundary';
import { BackButton } from '@/shared/ui/button';
import { PageErrorFallback, QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { PageLoader } from '@/shared/ui/loading/PageLoader';
import { spinner as pageLoaderSpinner } from '@/shared/ui/loading/PageLoader.css.ts';
import { toastError } from '@/shared/ui/toast';

import * as styles from './index.css';

type ContainerRef = React.RefObject<HTMLDivElement | null>;

const REFRESH_ERROR_MESSAGE = '새로고침하지 못했어요. 다시 시도해주세요.';

function PullIndicator({
  isRefreshing,
  pullProgress,
}: {
  isRefreshing: boolean;
  pullProgress: number;
}) {
  if (!isRefreshing && pullProgress <= 0) return null;
  return (
    <div className={styles.pullIndicator} aria-hidden>
      {isRefreshing ? (
        <>
          <div className={pageLoaderSpinner} />
          <p className={styles.pullText}>새로고침 중</p>
        </>
      ) : (
        <p className={styles.pullHint}>
          {pullProgress >= 1 ? '놓으면 새로고침' : '당겨서 새로고침'}
        </p>
      )}
    </div>
  );
}

function MemberListContent({
  crewId,
  containerRef,
}: {
  crewId: number;
  containerRef: ContainerRef;
}) {
  const queryClient = useQueryClient();

  const query = useCrewMembers(crewId);
  const isDeletingRef = useRef(false);

  const { bottomSentinelRef } = useInfiniteScroll({
    scrollRef: containerRef,
    hasNextPage: query.hasNextPage && !query.isFetchNextPageError,
    isFetchingNextPage: query.isFetchingNextPage,
    fetchNextPage: query.fetchNextPage,
  });

  const { isRefreshing, pullProgress } = usePullToRefresh({
    scrollRef: containerRef,
    onRefresh: async () => {
      await query.refetch({ throwOnError: true });
    },
    onError: () => toastError(REFRESH_ERROR_MESSAGE),
  });

  const deleteMutation = useMutation({
    ...crewQueries.deleteCrewMember,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: crewQueries.crewMembersKey(crewId),
      });
    },
    onSettled: () => {
      isDeletingRef.current = false;
    },
  });

  const handleDeleteMember = (targetMemberId: number) => {
    if (isDeletingRef.current) return;
    isDeletingRef.current = true;
    deleteMutation.mutate({ crewId, targetMemberId });
  };

  return (
    <>
      <PullIndicator isRefreshing={isRefreshing} pullProgress={pullProgress} />
      <p className={styles.totalCount}>총 {query.totalCount}명</p>
      <MemberList
        members={query.members}
        onDeleteMember={handleDeleteMember}
        isDeletingMemberId={
          deleteMutation.isPending
            ? deleteMutation.variables?.targetMemberId
            : undefined
        }
      />
      {query.isFetchNextPageError ? (
        <QueryErrorFallback
          message="멤버 목록을 더 불러오지 못했어요"
          onRetry={() => {
            void query.fetchNextPage();
          }}
          isRetrying={query.isFetchingNextPage}
        />
      ) : query.members.length === 0 ? (
        <p>크루 멤버가 없어요</p>
      ) : null}
      {query.isFetchingNextPage && (
        <p role="status">멤버를 불러오는 중이에요</p>
      )}
      <div ref={bottomSentinelRef} className={styles.sentinel} aria-hidden />
    </>
  );
}

function RequestListContent({
  crewId,
  containerRef,
}: {
  crewId: number;
  containerRef: ContainerRef;
}) {
  const query = useSuspenseQuery(crewQueries.joinRequestsQuery(crewId));
  const requests = query.data.result ?? [];

  const { isRefreshing, pullProgress } = usePullToRefresh({
    scrollRef: containerRef,
    onRefresh: async () => {
      await query.refetch({ throwOnError: true });
    },
    onError: () => toastError(REFRESH_ERROR_MESSAGE),
  });

  return (
    <>
      <PullIndicator isRefreshing={isRefreshing} pullProgress={pullProgress} />
      {requests.length > 0 ? (
        <RequestList crewId={crewId} requests={requests} />
      ) : (
        <RequestListEmpty />
      )}
    </>
  );
}

function useIsCrewLeader(crewId: number) {
  const { data: myCrews } = useSuspenseQuery(userQueries.myCrewsQuery());
  return myCrews.some(
    (crew) =>
      crew.crewId === crewId &&
      crew.memberStatus === 'JOINED' &&
      crew.memberRole === MEMBER_ROLE.LEADER
  );
}

/** 탭의 요청 수 배지. 조회 실패 시 배지만 생략한다. */
function RequestCountTab(
  props: Omit<TabProps, 'requestCount'> & {
    crewId: number;
  }
) {
  const isLeader = useIsCrewLeader(props.crewId);
  if (!isLeader) return <MemberManagementTab {...props} />;
  return <LeaderRequestCountTab {...props} />;
}

function LeaderRequestCountTab({
  crewId,
  ...props
}: Omit<TabProps, 'requestCount'> & { crewId: number }) {
  const { data } = useSuspenseQuery(crewQueries.joinRequestsQuery(crewId));
  return (
    <MemberManagementTab {...props} requestCount={data.result?.length ?? 0} />
  );
}

type TabProps = React.ComponentProps<typeof MemberManagementTab>;

function CrewMemberManageBody({
  crewId,
  activeTab,
  containerRef,
}: {
  crewId: number;
  activeTab: 'member' | 'request';
  containerRef: ContainerRef;
}) {
  const isLeader = useIsCrewLeader(crewId);

  if (!isLeader) {
    return <PageErrorFallback message="크루 리더만 멤버를 관리할 수 있어요" />;
  }

  return activeTab === 'request' ? (
    <AsyncBoundary
      key="request"
      suspenseFallback={<PageLoader />}
      errorFallback={({ reset }) => (
        <QueryErrorFallback
          message="가입 요청 목록을 불러오지 못했어요"
          onRetry={reset}
        />
      )}
    >
      <RequestListContent crewId={crewId} containerRef={containerRef} />
    </AsyncBoundary>
  ) : (
    <AsyncBoundary
      key="member"
      suspenseFallback={<PageLoader />}
      errorFallback={({ reset }) => (
        <QueryErrorFallback
          message="멤버 목록을 불러오지 못했어요"
          onRetry={reset}
        />
      )}
    >
      <MemberListContent crewId={crewId} containerRef={containerRef} />
    </AsyncBoundary>
  );
}

export function CrewMemberManagePage({
  params,
}: {
  params?: { id?: string; initialTab?: 'member' | 'request' };
}) {
  const [activeTab, setActiveTab] = useState<'member' | 'request'>(
    params?.initialTab ?? 'member'
  );
  const crewId = Number(params?.id) || 0;
  const mainContainerRef = useRef<HTMLDivElement | null>(null);
  const tab = (
    <MemberManagementTab activeTab={activeTab} onTabChange={setActiveTab} />
  );

  return (
    <AppScreen backgroundColor={vars.colors.white}>
      <AppLayout>
        <div className={styles.headerWrapper}>
          <Header left={<BackButton />} center="멤버 관리" />
          <AsyncBoundary suspenseFallback={tab} errorFallback={tab}>
            <RequestCountTab
              crewId={crewId}
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          </AsyncBoundary>
        </div>
        <div
          className={`${styles.mainContainer}${activeTab === 'request' ? ` ${styles.noPaddingTop}` : ''}`}
          ref={mainContainerRef}
        >
          <AsyncBoundary
            suspenseFallback={<PageLoader />}
            errorFallback={({ reset }) => (
              <QueryErrorFallback
                message="크루 정보를 불러오지 못했어요"
                onRetry={reset}
              />
            )}
          >
            <CrewMemberManageBody
              crewId={crewId}
              activeTab={activeTab}
              containerRef={mainContainerRef}
            />
          </AsyncBoundary>
        </div>
      </AppLayout>
    </AppScreen>
  );
}
