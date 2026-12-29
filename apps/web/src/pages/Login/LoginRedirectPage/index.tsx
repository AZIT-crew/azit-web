import { vars } from '@azit/design-system';
import { Button } from '@azit/design-system/button';
import { AppScreen } from '@stackflow/plugin-basic-ui';
import { useQueryClient } from '@tanstack/react-query';

import { userQueries } from '@/entities/User/api/queries';

import { useKakaoCode } from '@/shared/auth/model/useKakaoCode';
import { useFlow } from '@/shared/lib/stackflow/useFlow';
import { toastError } from '@/shared/ui/toast';

import * as styles from './index.css';

export function LoginRedirectPage() {
  const { replace } = useFlow();
  const queryClient = useQueryClient();
  const { isLoading, hasError, isInvalidAccess } = useKakaoCode({
    onLinkSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: userQueries.myProvidersKey(),
      }),
    onLinkError: (message) => toastError(message),
  });

  const handleRetry = () => {
    replace('LoginPage', {});
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className={styles.logoWrapper}>
          <img
            src="/icons/icon-splash-logo.png"
            alt="AZIT"
            className={styles.logoImage}
          />
          <p className={styles.statusText}>로그인 중입니다...</p>
        </div>
      );
    }

    if (hasError) {
      return (
        <div className={styles.logoWrapper}>
          <img
            src="/icons/icon-splash-logo.png"
            alt="AZIT"
            className={styles.logoImage}
          />
          <p className={styles.statusText}>로그인에 실패했습니다</p>
          <Button onClick={handleRetry}>다시 시도</Button>
        </div>
      );
    }

    if (isInvalidAccess) {
      return (
        <div className={styles.logoWrapper}>
          <img
            src="/icons/icon-splash-logo.png"
            alt="AZIT"
            className={styles.logoImage}
          />
          <p className={styles.statusText}>잘못된 접근입니다</p>
          <Button onClick={handleRetry}>돌아가기</Button>
        </div>
      );
    }

    return null;
  };

  return (
    <AppScreen
      backgroundImage={`linear-gradient(180deg, ${vars.colors.blue90} 0%, #000b1d 100%)`}
    >
      <section className={styles.loginContainer}>{renderContent()}</section>
    </AppScreen>
  );
}
