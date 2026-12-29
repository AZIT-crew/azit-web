import { config as reactConfig } from '@azit/eslint/react';
import { defineConfig, globalIgnores } from 'eslint/config';
import importPlugin from 'eslint-plugin-import';

import { asyncErrorRuleConfig } from './eslint/asyncErrorRules.js';
import { conventionRuleConfigs } from './eslint/conventionRules.js';
import { fsdRuleConfig } from './eslint/fsdRules.js';

const eslintConfig = [
  globalIgnores(['dist', 'src/shared/api/apiTypes.ts']),
  ...reactConfig,
  // 에디터 안내용. CI 차단은 eslint.strict.config.js(lint:strict)가 맡는다.
  asyncErrorRuleConfig,
  fsdRuleConfig,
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
    },
    rules: {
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
  ...conventionRuleConfigs,
];

export default defineConfig(eslintConfig);
