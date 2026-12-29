import pluginReact from 'eslint-plugin-react';
import pluginReactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/**
 * CI에서 실제로 실패시켜야 하는 규칙 전용 설정의 기반.
 *
 * base.js는 eslint-plugin-only-warn으로 모든 error를 warning으로 바꾸므로,
 * 이 설정은 base.js를 import하지 않고 TS/JSX 파싱만 제공한다.
 *
 * @type {import("eslint").Linter.Config[]}
 * */
export const config = [
  {
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    // eslint-disable 주석이 참조하거나 앱 strict 설정이 개별 규칙을 켤 플러그인만 등록한다.
    // (여기서는 규칙을 켜지 않음)
    plugins: {
      react: pluginReact,
      'react-hooks': pluginReactHooks,
      '@typescript-eslint': tseslint.plugin,
    },
    settings: { react: { version: 'detect' } },
    linterOptions: {
      // 다른 규칙용 eslint-disable 주석은 이 설정에서 검사하지 않는다.
      reportUnusedDisableDirectives: 'off',
    },
  },
];
