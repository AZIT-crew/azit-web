import { ErrorBoundary } from '@sentry/react';
import { QueryErrorResetBoundary } from '@tanstack/react-query';
import { Suspense, type ReactNode } from 'react';

export interface AsyncErrorFallbackProps {
  error: unknown;
  /** 실패한 쿼리를 초기화하고 하위 트리를 다시 렌더링한다. */
  reset: () => void;
}

interface Props {
  children: ReactNode;
  suspenseFallback: ReactNode;
  /**
   * 조회 에러 UI. 에러 처리는 이 경로로만 한다.
   * 재시도가 필요하면 함수 형태로 받아 reset을 호출한다.
   */
  errorFallback: ReactNode | ((props: AsyncErrorFallbackProps) => ReactNode);
}

/**
 * Suspense + ErrorBoundary + QueryErrorResetBoundary 묶음.
 *
 * useSuspenseQuery 계열에서 던진 에러를 받아 errorFallback을 그리고,
 * reset 시 실패한 쿼리를 초기화해 다시 요청한다.
 * 컴포넌트에서 isError로 직접 분기하지 않는다.
 */
export function AsyncBoundary({
  children,
  suspenseFallback,
  errorFallback,
}: Props) {
  return (
    <QueryErrorResetBoundary>
      {({ reset: resetQueries }) => (
        <ErrorBoundary
          onReset={resetQueries}
          fallback={({ error, resetError }) => (
            <>
              {typeof errorFallback === 'function'
                ? errorFallback({ error, reset: resetError })
                : errorFallback}
            </>
          )}
        >
          <Suspense fallback={suspenseFallback}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
