import { config as reactConfig } from '@azit/eslint/react';
import { defineConfig, globalIgnores } from 'eslint/config';
import importPlugin from 'eslint-plugin-import';

import { asyncErrorRuleConfig } from './eslint/asyncErrorRules.js';
import { conventionPlugin } from './eslint/conventionPlugin.js';

/**
 * FSD (Feature Sliced Design) import rules
 *
 * Layer hierarchy (can only import from same or lower layer):
 *   app → pages → widgets → features → entities → shared
 *
 * Cross-slice rules:
 *   @/features/{Slice} can only be imported from pages/{Slice}, features/{Slice}, or widgets/
 *   @/widgets/{Slice} can only be imported from pages/ or widgets/{Slice} itself
 *   @/entities/{Slice} cannot be imported from another entities/{Slice}
 */

// Layers that each layer is forbidden from importing
const LAYER_FORBIDDEN_IMPORTS = {
  shared: ['pages', 'widgets', 'features', 'entities'],
  entities: ['pages', 'widgets', 'features'],
  features: ['pages', 'widgets'],
  widgets: ['pages'],
};

const LAYERS = Object.keys(LAYER_FORBIDDEN_IMPORTS);

const featureSlicePlugin = {
  rules: {
    'no-cross-slice-import': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'features/{Slice} 파일은 pages/{Slice} 또는 widgets/ 내부에서만 import 가능합니다.',
        },
        messages: {
          restricted:
            "'@/features/{{slice}}' 는 'pages/{{slice}}' 또는 'widgets/{{slice}}' 내부에서만 import 할 수 있습니다.",
        },
        schema: [],
      },
      create(context) {
        return {
          ImportDeclaration(node) {
            const importPath = node.source.value;
            const match = importPath.match(/^@\/features\/([^/]+)/);
            if (!match) return;

            const slice = match[1];
            const filename = context.filename.replace(/\\/g, '/');

            const isInMatchingPage = filename.includes(`/src/pages/${slice}/`);
            const isInSameFeature = filename.includes(
              `/src/features/${slice}/`
            );
            const isInWidgets = filename.includes('/src/widgets/');

            if (!isInMatchingPage && !isInSameFeature && !isInWidgets) {
              context.report({
                node,
                messageId: 'restricted',
                data: { slice },
              });
            }
          },
        };
      },
    },

    'no-cross-widget-import': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'widgets/{Slice}는 다른 widgets/{Slice}에서 import할 수 없습니다.',
        },
        messages: {
          restricted:
            "'@/widgets/{{slice}}' 는 'widgets/{{slice}}' 내부에서만 import 할 수 있습니다. (다른 widgets 슬라이스에서 참조 불가)",
        },
        schema: [],
      },
      create(context) {
        return {
          ImportDeclaration(node) {
            const importPath = node.source.value;
            const match = importPath.match(/^@\/widgets\/([^/]+)/);
            if (!match) return;

            const importedSlice = match[1];
            const filename = context.filename.replace(/\\/g, '/');

            const currentWidgetMatch = filename.match(
              /\/src\/widgets\/([^/]+)\//
            );
            if (!currentWidgetMatch) return;

            const currentSlice = currentWidgetMatch[1];
            if (currentSlice !== importedSlice) {
              context.report({
                node,
                messageId: 'restricted',
                data: { slice: importedSlice },
              });
            }
          },
        };
      },
    },

    'no-cross-entity-import': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'entities/{Slice}는 다른 entities/{Slice}에서 import할 수 없습니다.',
        },
        messages: {
          restricted:
            "'@/entities/{{slice}}' 는 'entities/{{slice}}' 내부에서만 import 할 수 있습니다. (다른 entities 슬라이스에서 참조 불가)",
        },
        schema: [],
      },
      create(context) {
        return {
          ImportDeclaration(node) {
            const importPath = node.source.value;
            const match = importPath.match(/^@\/entities\/([^/]+)/);
            if (!match) return;

            const importedSlice = match[1];
            const filename = context.filename.replace(/\\/g, '/');

            const currentEntityMatch = filename.match(
              /\/src\/entities\/([^/]+)\//
            );
            if (!currentEntityMatch) return;

            const currentSlice = currentEntityMatch[1];
            if (currentSlice !== importedSlice) {
              context.report({
                node,
                messageId: 'restricted',
                data: { slice: importedSlice },
              });
            }
          },
        };
      },
    },

    'no-upper-layer-import': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'FSD 계층 규칙: 하위 레이어는 상위 레이어를 import할 수 없습니다.',
        },
        messages: {
          restricted:
            "'{{currentLayer}}' 레이어는 '{{importLayer}}' 레이어를 import할 수 없습니다. (pages → features → entities → shared)",
        },
        schema: [],
      },
      create(context) {
        return {
          ImportDeclaration(node) {
            const importPath = node.source.value;
            const filename = context.filename.replace(/\\/g, '/');

            const layerPattern = new RegExp(`/src/(${LAYERS.join('|')})/`);
            const currentMatch = filename.match(layerPattern);
            if (!currentMatch) return;
            const currentLayer = currentMatch[1];

            const importMatch = importPath.match(
              new RegExp(`^@/(${LAYERS.join('|')})/`)
            );
            if (!importMatch) return;
            const importLayer = importMatch[1];

            const forbidden = LAYER_FORBIDDEN_IMPORTS[currentLayer] ?? [];
            if (forbidden.includes(importLayer)) {
              context.report({
                node,
                messageId: 'restricted',
                data: { currentLayer, importLayer },
              });
            }
          },
        };
      },
    },
  },
};

const eslintConfig = [
  globalIgnores(['dist', 'src/shared/api/apiTypes.ts']),
  ...reactConfig,
  // 에디터 안내용. CI 차단은 eslint.strict.config.js(lint:strict)가 맡는다.
  asyncErrorRuleConfig,
  {
    files: ['src/app/mocks/handlers/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['msw', 'msw/*'],
              message:
                'API mock은 OpenAPI 계약을 검사하는 ../api의 mockApi를 사용하세요.',
            },
          ],
        },
      ],
    },
  },
  {
    plugins: {
      import: importPlugin,
      'feature-slice': featureSlicePlugin,
    },
    rules: {
      'feature-slice/no-cross-slice-import': 'error',
      'feature-slice/no-cross-entity-import': 'error',
      'feature-slice/no-upper-layer-import': 'error',
      'feature-slice/no-cross-widget-import': 'error',
      'import/order': [
        'error',
        {
          groups: ['builtin', 'external', ['parent', 'sibling'], 'index'],
          pathGroups: [
            { pattern: '@/app/**', group: 'external', position: 'after' },
            { pattern: '@/pages/**', group: 'external', position: 'after' },
            { pattern: '@/widgets/**', group: 'external', position: 'after' },
            { pattern: '@/features/**', group: 'external', position: 'after' },
            { pattern: '@/entities/**', group: 'external', position: 'after' },
            { pattern: '@/shared/**', group: 'external', position: 'after' },
          ],
          alphabetize: {
            order: 'asc',
            caseInsensitive: true,
          },
          'newlines-between': 'always',
        },
      ],
    },
  },
  {
    /**
     * 네이밍·파일 구조 컨벤션
     * AI가 코드를 생성할 때 기존 스타일에서 벗어나는 것을 lint 단계에서 바로 잡아요.
     */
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

export default defineConfig(eslintConfig);
