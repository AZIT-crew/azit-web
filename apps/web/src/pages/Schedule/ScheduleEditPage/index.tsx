import { vars } from '@azit/design-system';
import { Button } from '@azit/design-system/button';
import { Header } from '@azit/design-system/header';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useRef } from 'react';

import {
  initializeScheduleFormValues,
  buildUpdateSchedulePayload,
  isScheduleFormValid,
} from '@/widgets/ScheduleForm/model/scheduleForm';
import { useScheduleFormState } from '@/widgets/ScheduleForm/model/useScheduleFormState';
import { ScheduleForm } from '@/widgets/ScheduleForm/ui';

import { scheduleQueries } from '@/features/Schedule/api/queries';

import { userQueries } from '@/entities/User/api/queries';

import { MEMBER_ROLE } from '@/shared/constants/member-role';
import { useFlow } from '@/shared/lib/stackflow/useFlow';
import { AsyncBoundary } from '@/shared/ui/async-boundary';
import { BackButton } from '@/shared/ui/button';
import { PageErrorFallback, QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { PageLoader } from '@/shared/ui/loading/PageLoader';

import * as styles from './index.css';

interface ScheduleEditParams {
  id: number;
  crewId?: number;
}

export function ScheduleEditPage({ params }: { params: ScheduleEditParams }) {
  return (
    <AppScreen backgroundColor={vars.colors.white}>
      <AppLayout>
        <div className={styles.headerWrapper}>
          <Header sticky left={<BackButton />} center="일정 수정하기" />
        </div>
        <AsyncBoundary
          suspenseFallback={<PageLoader />}
          errorFallback={({ reset }) => (
            <QueryErrorFallback
              message="일정 정보를 불러오지 못했어요"
              onRetry={reset}
            />
          )}
        >
          <ScheduleEditContent params={params} />
        </AsyncBoundary>
      </AppLayout>
    </AppScreen>
  );
}

function ScheduleEditContent({ params }: { params: ScheduleEditParams }) {
  const { data: myCrews } = useSuspenseQuery(userQueries.myCrewsQuery());
  const joinedCrew =
    myCrews.find(
      (c) =>
        c.memberStatus === 'JOINED' &&
        (!params.crewId || c.crewId === Number(params.crewId))
    ) ?? null;

  if (!joinedCrew) {
    return <PageErrorFallback message="일정을 수정할 크루를 찾을 수 없어요" />;
  }
  return (
    <ScheduleEditForm
      crewId={joinedCrew.crewId}
      scheduleId={params.id}
      isLeader={joinedCrew.memberRole === MEMBER_ROLE.LEADER}
    />
  );
}

function ScheduleEditForm({
  crewId,
  scheduleId,
  isLeader,
}: {
  crewId: number;
  scheduleId: number;
  isLeader: boolean;
}) {
  const { pop, push } = useFlow();
  const queryClient = useQueryClient();
  const isSubmittingRef = useRef(false);

  const { data: detailData } = useSuspenseQuery(
    scheduleQueries.scheduleDetailQuery(crewId, scheduleId)
  );

  const { formValues, setFormValues, validateForm } = useScheduleFormState(
    initializeScheduleFormValues({ initialValues: detailData.result })
  );

  const updateMutation = useMutation({
    ...scheduleQueries.updateScheduleMutation,
    meta: {
      errorMessages: {
        SCHEDULE_INTERVAL_TOO_CLOSE: '이전 일정과 시작 시간이 너무 가깝습니다',
      },
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduleQueries.all });
      pop();
    },
    onSettled: () => {
      isSubmittingRef.current = false;
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    if (!validateForm()) return;

    const payload = buildUpdateSchedulePayload(formValues);
    isSubmittingRef.current = true;
    updateMutation.mutate({ crewId, scheduleId, payload });
  };

  return (
    <div className={styles.mainContainer}>
      <div className={styles.formWrapper}>
        <ScheduleForm
          formId="schedule-edit-form"
          values={formValues}
          onValuesChange={setFormValues}
          onSubmit={handleSubmit}
          isLeader={isLeader}
          onMapSearchClick={() => push('ScheduleLocationPage', {})}
        />
      </div>
      <div className={styles.footerWrapper}>
        <Button
          type="submit"
          form="schedule-edit-form"
          size="large"
          isLoading={updateMutation.isPending}
          disabled={!isScheduleFormValid(formValues)}
          state={isScheduleFormValid(formValues) ? 'active' : 'disabled'}
        >
          수정하기
        </Button>
      </div>
    </div>
  );
}
