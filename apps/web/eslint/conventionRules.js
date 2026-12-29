import { conventionPlugin } from './conventionPlugin.js';

/**
 * 네이밍·파일 구조 컨벤션
 * AI가 코드를 생성할 때 기존 스타일에서 벗어나는 것을 lint 단계에서 바로 잡아요.
 *
 * eslint.config.js(에디터)와 eslint.strict.config.js(CI 차단)가 함께 써요.
 * react, @typescript-eslint, import 플러그인은 각 설정에서 등록돼 있어야 해요.
 */
export const conventionRuleConfigs = [
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/shared/api/apiTypes.ts'],
    plugins: {
      'azit-convention': conventionPlugin,
    },
    rules: {
      'azit-convention/filename-convention': 'error',
      'azit-convention/export-matches-filename': 'error',
      'azit-convention/style-file-pair': 'error',
      'azit-convention/use-state-naming': 'error',

      // 컴포넌트는 function 선언문으로 작성해요. (memo(function Foo() {}) 허용)
      'react/function-component-definition': [
        'error',
        {
          namedComponents: 'function-declaration',
          unnamedComponents: 'function-expression',
        },
      ],
      // 객체 타입은 interface 로 선언해요. (union 등은 type 사용 가능)
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      // named export 만 사용해요.
      'import/no-default-export': 'error',
      // enum 대신 `as const` 객체를 사용해요. (예: RUN_TYPE)
      // no-restricted-syntax 는 다른 설정(asyncErrorRules)과 옵션이 덮어써지므로 전용 규칙을 써요.
      'azit-convention/no-enum': 'error',
      '@typescript-eslint/naming-convention': [
        'error',
        // 기본: camelCase
        {
          selector: 'default',
          format: ['camelCase'],
          leadingUnderscore: 'allow',
        },
        // 모듈 최상위 상수만 UPPER_CASE 허용 (예: END_POINT, RUN_TYPE)
        {
          selector: 'variable',
          modifiers: ['const', 'global'],
          format: ['camelCase', 'PascalCase', 'UPPER_CASE'],
          leadingUnderscore: 'allow',
        },
        // 지역 변수: camelCase, 컴포넌트를 담는 경우 PascalCase
        {
          selector: 'variable',
          format: ['camelCase', 'PascalCase'],
          leadingUnderscore: 'allow',
        },
        // 함수: camelCase, 컴포넌트는 PascalCase
        { selector: 'function', format: ['camelCase', 'PascalCase'] },
        {
          selector: 'parameter',
          format: ['camelCase', 'PascalCase'],
          leadingUnderscore: 'allow',
        },
        // 타입·인터페이스: PascalCase, I 접두사 금지
        { selector: 'typeLike', format: ['PascalCase'] },
        {
          selector: 'interface',
          format: ['PascalCase'],
          custom: { regex: '^I[A-Z]', match: false },
        },
        // 외부 API 응답·헤더 키 등은 강제하지 않아요.
        {
          selector: [
            'objectLiteralProperty',
            'objectLiteralMethod',
            'typeProperty',
            'typeMethod',
            'enumMember',
            'import',
          ],
          format: null,
        },
      ],
    },
  },
  {
    // 테스트·mock 은 vi.fn() 핸들러 등 자유로운 이름을 허용해요.
    files: ['src/**/*.test.{ts,tsx}', 'src/app/mocks/**'],
    rules: {
      'azit-convention/use-state-naming': 'off',
      '@typescript-eslint/naming-convention': 'off',
    },
  },
];
