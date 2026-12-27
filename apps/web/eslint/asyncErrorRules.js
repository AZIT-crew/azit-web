/**
 * 에러 처리 구조 규칙
 *
 * 에러 처리 경로는 ReactQueryProvider에서 한 곳으로 정해져 있다.
 *   - 조회 에러: 전역 throwOnError 정책으로 바운더리(AsyncBoundary / DomainErrorBoundary)에 던진다.
 *   - mutation 에러: MutationCache.onError가 Sentry 기록과 토스트를 처리하고,
 *     문구는 meta.errorMessages로 바꾼다.
 * 이 경로를 우회해 컴포넌트마다 에러를 다시 처리하는 패턴을 막는다.
 */
export const ASYNC_ERROR_RULE_FILES = [
  'src/pages/**/*.{ts,tsx}',
  'src/widgets/**/*.{ts,tsx}',
  'src/features/**/*.{ts,tsx}',
];

export const asyncErrorRules = {
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: '@tanstack/react-query',
          importNames: ['useQuery', 'useInfiniteQuery', 'useQueries'],
          message:
            '조회는 useSuspenseQuery 계열과 AsyncBoundary로 처리하세요. 에러는 바운더리가 받습니다.',
        },
      ],
    },
  ],
  'no-restricted-syntax': [
    'error',
    {
      // refetch({ throwOnError: true })처럼 호출 시점에 에러를 받는 용도는 허용한다.
      selector:
        ":not(CallExpression[callee.property.name=/^(refetch|fetchNextPage|fetchPreviousPage)$/] > ObjectExpression) > Property[key.name='throwOnError']",
      message:
        '전역 throwOnError 정책(ReactQueryProvider)을 끄지 마세요. 에러 UI는 AsyncBoundary의 errorFallback으로 처리하세요.',
    },
    {
      selector: "MemberExpression[property.name='isError']",
      message:
        '컴포넌트에서 isError로 분기하지 마세요. 조회 에러는 AsyncBoundary가 처리합니다.',
    },
    {
      selector:
        "CallExpression[callee.name=/^(useMutation|mutationOptions)$/] Property[key.name='onError'] > ArrowFunctionExpression[body.type='CallExpression'][body.callee.name='toastError']",
      message:
        '단순 에러 토스트는 전역 MutationCache가 처리합니다. 문구를 바꾸려면 meta.errorMessages를 사용하세요.',
    },
    {
      selector:
        "CallExpression[callee.name=/^(useMutation|mutationOptions)$/] Property[key.name='onError'] > ArrowFunctionExpression > BlockStatement[body.length=1] > ExpressionStatement > CallExpression[callee.name='toastError']",
      message:
        '단순 에러 토스트는 전역 MutationCache가 처리합니다. 문구를 바꾸려면 meta.errorMessages를 사용하세요.',
    },
  ],
};

/** @type {import("eslint").Linter.Config} */
export const asyncErrorRuleConfig = {
  files: ASYNC_ERROR_RULE_FILES,
  ignores: ['**/*.test.{ts,tsx}'],
  rules: asyncErrorRules,
};
