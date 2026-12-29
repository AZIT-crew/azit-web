import { vars } from '@azit/design-system';
import { Button } from '@azit/design-system/button';
import { Header } from '@azit/design-system/header';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import {
  initializeScheduleFormValues,
  buildCreateSchedulePayload,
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
import { QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { PageLoader } from '@/shared/ui/loading/PageLoader';
import { toastError } from '@/shared/ui/toast';

import * as styles from './index.css';

interface ScheduleCreateParams {
  date?: Date;
  crewId?: number;
}

export function ScheduleCreatePage({
  params,
}: {
  params?: ScheduleCreateParams;
}) {
  return (
    <AppScreen backgroundColor={vars.colors.white}>
      <AppLayout>
        <div className={styles.headerWrapper}>
          <Header sticky left={<BackButton />} center="일정 등록하기" />
        </div>
        <AsyncBoundary
          suspenseFallback={<PageLoader />}
          errorFallback={({ reset }) => (
            <QueryErrorFallback
              message="크루 정보를 불러오지 못했어요"
              onRetry={reset}
            />
          )}
        >
          <ScheduleCreateContent params={params} />
        </AsyncBoundary>
      </AppLayout>
    </AppScreen>
  );
}

function ScheduleCreateContent({ params }: { params?: ScheduleCreateParams }) {
  const { pop, push } = useFlow();

  const { data: myCrews } = useSuspenseQuery(userQueries.myCrewsQuery());
  const joinedCrew =
    myCrews.find(
      (c) =>
        c.memberStatus === 'JOINED' &&
        (!params?.crewId || c.crewId === Number(params.crewId))
    ) ?? null;
  const crewId = joinedCrew?.crewId ?? 0;
  const isLeader = joinedCrew?.memberRole === MEMBER_ROLE.LEADER;

  const { formValues, setFormValues, validateForm } = useScheduleFormState(
    initializeScheduleFormValues({ params })
  );

  useEffect(() => {
    if (joinedCrew && !isLeader) {
      setFormValues((prev) => ({ ...prev, runType: 'LIGHTNING' }));
    }
  }, [joinedCrew, isLeader, setFormValues]);

  const queryClient = useQueryClient();
  const isSubmittingRef = useRef(false);
  const createMutation = useMutation({
    ...scheduleQueries.createScheduleMutation,
    meta: {
      errorMessages: {
        SCHEDULE_INTERVAL_TOO_CLOSE: '이전 일정과 시작 시간이 너무 가깝습니다',
      },
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: scheduleQueries.all,
        refetchType: 'all',
      });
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
    if (crewId <= 0) {
      toastError('크루 정보를 불러오지 못했습니다. 다시 시도해주세요.');
      return;
    }
    const payload = buildCreateSchedulePayload(formValues);
    if (!payload) return;
    isSubmittingRef.current = true;
    createMutation.mutate({ crewId, payload });
  };

  return (
    <div className={styles.mainContainer}>
      <div className={styles.formWrapper}>
        <ScheduleForm
          formId="schedule-create-form"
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
          form="schedule-create-form"
          size="large"
          isLoading={createMutation.isPending}
          disabled={!isScheduleFormValid(formValues)}
          state={isScheduleFormValid(formValues) ? 'active' : 'disabled'}
        >
          등록하기
        </Button>
      </div>
    </div>
  );
}
