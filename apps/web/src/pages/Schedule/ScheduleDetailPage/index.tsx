import { vars } from '@azit/design-system';
import { AlertDialog } from '@azit/design-system/alert-dialog';
import { Button } from '@azit/design-system/button';
import { Header } from '@azit/design-system/header';
import { ShareIcon } from '@azit/design-system/icon';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useMemo, useRef, Suspense, type ReactNode } from 'react';

import { ScheduleDetailSkeleton } from '@/widgets/Skeleton/ui';

import { scheduleQueries } from '@/features/Schedule/api/queries';
import { useScheduleDetailQuery } from '@/features/Schedule/model/useScheduleDetailQuery';
import { useScheduleParticipateActions } from '@/features/Schedule/model/useScheduleParticipateActions';
import {
  ScheduleDetailHeaderSection,
  ScheduleDetailInfoSection,
  ScheduleDetailDescriptionSection,
  SchedulePreparationList,
  ScheduleParticipantList,
} from '@/features/Schedule/ui';

import {
  formatDistance,
  formatMeetTime,
  formatPace,
} from '@/entities/Schedule/lib/formatter';
import type { CrewScheduleDetailResponse } from '@/entities/Schedule/model/schedule.model';
import { userQueries } from '@/entities/User/api/queries';

import { bridge } from '@/shared/lib/bridge';
import { useFlow } from '@/shared/lib/stackflow/useFlow';
import { useStack } from '@/shared/lib/stackflow/useStack';
import { BackButton } from '@/shared/ui/button';
import {
  BusinessErrorFallback,
  DomainErrorBoundary,
  QueryErrorFallback,
} from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { Show } from '@/shared/ui/show';

import * as styles from './index.css';

const transformScheduleDetail = (detail: CrewScheduleDetailResponse) => {
  const { date, time } = formatMeetTime(detail.meetingAt);

  return {
    runType: detail.runType,
    distance: formatDistance(detail.distance),
    pace: formatPace(detail.pace),
    title: detail.title,
    creatorName: detail.creatorNickname,
    creatorRole: detail.creatorRole,
    creatorProfileImageUrl: detail.creatorProfileImageUrl,
    date,
    time,
    locationName: detail.locationInfo.placeName,
    detailedLocation: detail.locationInfo.meetingSpot,
    address: detail.locationInfo.address,
    latitude: detail.locationInfo.latitude,
    longitude: detail.locationInfo.longitude,
    description: detail.description,
    preparationItems: detail.supplies,
    participants: detail.participants,
    participantCount: detail.currentParticipants,
    maxParticipants: detail.maxParticipants,
    isCreator: detail.isMine,
    isParticipating: detail.isParticipating,
    isCheckedIn: detail.isCheckedIn,
    isModifiable: detail.isModifiable ?? true,
    isParticipationModifiable: detail.isParticipationModifiable ?? true,
    isFull: detail.currentParticipants === detail.maxParticipants,
    hasMoreParticipants: detail.hasMoreParticipants,
  };
};

interface ScheduleDetailPageProps {
  params: { id: number; crewId?: number };
}

function ScheduleDetailContent({
  scheduleId,
  onBack,
  requestedCrewId,
}: {
  scheduleId: number;
  requestedCrewId?: number;
  onBack: () => void;
}) {
  const { push } = useFlow();
  const queryClient = useQueryClient();

  const { data: myCrewsData } = useSuspenseQuery(userQueries.myCrewsQuery());
  const crewId =
    myCrewsData.find(
      (c) =>
        c.memberStatus === 'JOINED' &&
        (!requestedCrewId || c.crewId === Number(requestedCrewId))
    )?.crewId ?? 0;

  const detailQuery = useScheduleDetailQuery(crewId, scheduleId);
  const scheduleDetailData = detailQuery.data;
  // 예외: 캐시된 상세가 있는 상태에서 백그라운드 재조회만 실패한 경우.
  // 바운더리로 던지면 기존 상세가 사라지므로, 오래된 데이터로 참여하지 않도록
  // 하단 액션만 막고 재시도를 안내한다. (useScheduleDetailQuery.test.tsx)
  // eslint-disable-next-line no-restricted-syntax -- 위 사유로 바운더리 대신 인라인 처리
  const isStaleAfterRefetchError = detailQuery.isError;

  const scheduleDetailViewData = useMemo(
    () => transformScheduleDetail(scheduleDetailData.result),
    [scheduleDetailData]
  );

  const { participate, cancelParticipation, isPending } =
    useScheduleParticipateActions({
      crewId,
      scheduleId,
    });

  const isDeletingRef = useRef(false);
  const deleteScheduleMutation = useMutation({
    ...scheduleQueries.deleteSchedule,
    onSuccess: async () => {
      onBack();

      queryClient.removeQueries({
        queryKey: scheduleQueries.detail(scheduleId),
        // 닫히는 중인 상세의 캐시를 제거하면 observer가 삭제된 일정을 재요청한다.
        type: 'inactive',
      });
      await queryClient.invalidateQueries({
        queryKey: scheduleQueries.all,
        predicate: (query) => {
          const [, type] = query.queryKey;
          return (
            type !== 'detail' &&
            !(type === 'participants' && query.queryKey[2] === scheduleId)
          );
        },
      });
    },
    onSettled: () => {
      isDeletingRef.current = false;
    },
  });

  const handleEdit = () => {
    if (isDeletingRef.current) return;
    push('ScheduleEditPage', { id: scheduleId, crewId });
  };

  const handleDelete = () => {
    if (isDeletingRef.current || crewId <= 0 || scheduleId <= 0) return;
    isDeletingRef.current = true;
    deleteScheduleMutation.mutate({ crewId, scheduleId });
  };

  const handleSeeMoreParticipants = () => {
    push('ScheduleMembersPage', { id: scheduleId, crewId });
  };

  const isCreator = scheduleDetailViewData.isCreator;
  const isParticipating = scheduleDetailViewData.isParticipating;
  const isCheckedIn = scheduleDetailViewData.isCheckedIn;
  const isModifiable = scheduleDetailViewData.isModifiable;
  const isParticipationModifiable =
    scheduleDetailViewData.isParticipationModifiable;
  const isFull = scheduleDetailViewData.isFull;

  return (
    <>
      <ScheduleDetailHeader
        onBack={onBack}
        right={
          <button
            type="button"
            className={styles.shareButton}
            onClick={() => bridge.shareSchedule(String(scheduleId))}
            aria-label="공유하기"
          >
            <ShareIcon size={24} color="default" />
          </button>
        }
      />
      <div className={styles.mainContainer}>
        <ScheduleDetailHeaderSection
          runType={scheduleDetailViewData.runType}
          distance={scheduleDetailViewData.distance}
          pace={scheduleDetailViewData.pace}
          title={scheduleDetailViewData.title}
          creatorName={scheduleDetailViewData.creatorName}
          creatorProfileImageUrl={scheduleDetailViewData.creatorProfileImageUrl}
          creatorRole={scheduleDetailViewData.creatorRole}
        />
        <ScheduleDetailInfoSection
          date={scheduleDetailViewData.date}
          time={scheduleDetailViewData.time}
          locationName={scheduleDetailViewData.locationName}
          detailedLocation={scheduleDetailViewData.detailedLocation}
          address={scheduleDetailViewData.address}
          latitude={scheduleDetailViewData.latitude}
          longitude={scheduleDetailViewData.longitude}
        />
        <Show when={!!scheduleDetailViewData.description}>
          <ScheduleDetailDescriptionSection
            description={scheduleDetailViewData.description}
          />
        </Show>
        <Show when={scheduleDetailViewData.preparationItems.length > 0}>
          <SchedulePreparationList
            items={scheduleDetailViewData.preparationItems}
          />
        </Show>
        <ScheduleParticipantList
          participants={scheduleDetailViewData.participants}
          participantCount={scheduleDetailViewData.participantCount}
          maxParticipants={scheduleDetailViewData.maxParticipants}
          handleClickMore={handleSeeMoreParticipants}
        />
      </div>
      <div className={styles.footerWrapper}>
        {isStaleAfterRefetchError ? (
          <QueryErrorFallback
            message="일정 정보를 새로 불러오지 못했어요"
            onRetry={() => {
              void detailQuery.refetch();
            }}
            isRetrying={detailQuery.isFetching}
          />
        ) : (
          <>
            <Show when={!!isCheckedIn}>
              <Button size="large" state="disabled">
                이미 참여한 일정이에요
              </Button>
            </Show>
            <Show
              when={!isCheckedIn && !isCreator && isFull && !isParticipating}
            >
              <Button size="large" state="disabled">
                신청이 마감되었어요
              </Button>
            </Show>
            <Show when={!isCheckedIn && isCreator}>
              <div className={styles.creatorButtonWrapper}>
                <AlertDialog
                  trigger={
                    <Button
                      size="large"
                      state={isModifiable ? 'outline' : 'disabled'}
                      isLoading={deleteScheduleMutation.isPending}
                    >
                      삭제하기
                    </Button>
                  }
                  title="일정을 삭제하시겠어요?"
                  description="삭제된 일정은 복구할 수 없어요"
                  actionText="삭제하기"
                  cancelText="취소하기"
                  onAction={handleDelete}
                  actionDisabled={deleteScheduleMutation.isPending}
                />
                <Button
                  size="large"
                  state={isModifiable ? 'active' : 'disabled'}
                  onClick={handleEdit}
                  disabled={deleteScheduleMutation.isPending}
                >
                  수정하기
                </Button>
              </div>
            </Show>
            <Show when={!isCheckedIn && !isCreator && isParticipating}>
              <Button
                size="large"
                state={!isParticipationModifiable ? 'disabled' : 'outline'}
                isLoading={isPending}
                onClick={cancelParticipation}
              >
                취소하기
              </Button>
            </Show>
            <Show
              when={!isCheckedIn && !isCreator && !isFull && !isParticipating}
            >
              <Button
                size="large"
                onClick={participate}
                state={!isParticipationModifiable ? 'disabled' : 'active'}
                isLoading={isPending}
              >
                신청하기
              </Button>
            </Show>
          </>
        )}
      </div>
    </>
  );
}

function ScheduleDetailHeader({
  onBack,
  right,
}: {
  onBack: () => void;
  right?: ReactNode;
}) {
  return (
    <div className={styles.headerWrapper}>
      <Header left={<BackButton onClick={onBack} />} right={right} />
    </div>
  );
}

export function ScheduleDetailPage({ params }: ScheduleDetailPageProps) {
  const { pop } = useStack();
  const handleBack = () => pop('SchedulePage');

  return (
    <AppScreen backgroundColor={vars.colors.background}>
      <AppLayout>
        <DomainErrorBoundary
          fallback={({ error, reset }) => (
            <>
              <ScheduleDetailHeader onBack={handleBack} />
              <BusinessErrorFallback error={error} onReset={reset} />
            </>
          )}
        >
          <Suspense
            fallback={
              <>
                <ScheduleDetailHeader onBack={handleBack} />
                <ScheduleDetailSkeleton />
              </>
            }
          >
            <ScheduleDetailContent
              scheduleId={params.id}
              requestedCrewId={params.crewId}
              onBack={handleBack}
            />
          </Suspense>
        </DomainErrorBoundary>
      </AppLayout>
    </AppScreen>
  );
}
