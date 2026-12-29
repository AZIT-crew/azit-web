import { vars } from '@azit/design-system';
import { Header } from '@azit/design-system/header';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import { useSuspenseQuery } from '@tanstack/react-query';

import { notificationPreviewQueries } from '@/entities/Notification/api/queries';

import { useFlow } from '@/shared/lib/stackflow/useFlow';
import { useStack } from '@/shared/lib/stackflow/useStack';
import { AsyncBoundary } from '@/shared/ui/async-boundary';
import { BackButton } from '@/shared/ui/button';
import { QueryErrorFallback } from '@/shared/ui/error';
import { AppLayout } from '@/shared/ui/layout';
import { MenuItem } from '@/shared/ui/menu';

import * as styles from '../HomeNotificationPage/index.css';

export function NoticeListPage() {
  const { pop } = useStack();
  return (
    <AppScreen backgroundColor={vars.colors.white}>
      <AppLayout>
        <Header
          sticky
          left={<BackButton onClick={() => pop('Mypage')} />}
          center="공지사항"
        />
        <div className={styles.pageContainer}>
          <AsyncBoundary
            suspenseFallback={
              <p role="status" className={styles.message}>
                공지사항을 불러오는 중이에요
              </p>
            }
            errorFallback={({ reset }) => (
              <QueryErrorFallback
                message="공지사항을 불러오지 못했어요"
                onRetry={reset}
              />
            )}
          >
            <NoticeList />
          </AsyncBoundary>
        </div>
      </AppLayout>
    </AppScreen>
  );
}

function NoticeList() {
  const { push } = useFlow();
  const { data: notices } = useSuspenseQuery(
    notificationPreviewQueries.notices()
  );

  if (notices.length === 0) {
    return <p className={styles.message}>등록된 공지사항이 없어요</p>;
  }

  return notices.map((notice) => (
    <MenuItem
      key={notice.noticeId}
      item={{
        id: String(notice.noticeId),
        label: notice.title,
        type: 'navigation',
        value: notice.date,
        onNavigate: () =>
          push('NoticeDetailPage', {
            noticeId: String(notice.noticeId),
          }),
      }}
      onClick={(item) => {
        if (item.type === 'navigation') item.onNavigate();
      }}
    />
  ));
}
