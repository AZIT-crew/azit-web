import { config as strictConfig } from '@azit/eslint/strict';
import { defineConfig, globalIgnores } from 'eslint/config';
import importPlugin from 'eslint-plugin-import';

import { asyncErrorRuleConfig } from './eslint/asyncErrorRules.js';
import { conventionRuleConfigs } from './eslint/conventionRules.js';
import { fsdRuleConfig } from './eslint/fsdRules.js';

/**
 * CI에서 실패시켜야 하는 규칙만 모은 설정 (pnpm lint:strict).
 *
 * 공통 설정(@azit/eslint/base)은 eslint-plugin-only-warn으로 모든 error를
 * warning으로 바꾸기 때문에, 재발을 막아야 하는 규칙은 이 설정으로 따로 검사한다.
 */
export default defineConfig([
  globalIgnores(['dist', 'src/shared/api/apiTypes.ts']),
  ...strictConfig,
  // conventionRuleConfigs의 import/no-default-export용 (규칙은 켜지 않음)
  { plugins: { import: importPlugin } },
  asyncErrorRuleConfig,
  fsdRuleConfig,
  ...conventionRuleConfigs,
]);
