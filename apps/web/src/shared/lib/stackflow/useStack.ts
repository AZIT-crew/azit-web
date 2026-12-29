import { useStack as useStackState } from '@stackflow/react';

import type { ActivityName } from './activityPaths';
import { useFlow } from './useFlow';

export const useStack = () => {
  const { replace, pop: originalPop } = useFlow();
  const stack = useStackState();

  const pop = (fallback?: ActivityName) => {
    const visibleActivities = stack.activities.filter(
      (activity) => !activity.exitedBy
    );

    if (visibleActivities.length <= 1 && fallback) {
      replace(fallback, {});
      return;
    }

    originalPop();
  };

  return { pop };
};
