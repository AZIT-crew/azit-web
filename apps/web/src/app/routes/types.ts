import type { ComponentType } from 'react';

import type { ActivityName } from '@/shared/lib/stackflow/activityPaths';

export interface RouteConfig {
  name: ActivityName;
  element: ComponentType<any>;
  withAuth: boolean;
}
