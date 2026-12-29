import { useActions, type ActivityComponentType } from '@stackflow/react';

import type { ActivityName } from './activityPaths';

type Activities = Record<
  ActivityName,
  ActivityComponentType<Record<string, unknown>>
>;

/**
 * stackflow()가 만들어 주는 useFlow와 같은 훅이에요. (내부 구현이 useActions)
 * app/routes/stackflow.tsx를 import하면 shared → app → pages 순환이 생겨 여기서 타입만 붙여요.
 */
export function useFlow() {
  return useActions<Activities>();
}
