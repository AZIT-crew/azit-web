import type { MemberRole } from '@/entities/User/model';

import { useFlow } from '@/shared/lib/stackflow/useFlow';

import { getCrewMenu } from './menu';

export const useCrewMenu = (
  role: MemberRole,
  crewId: number,
  onReissueInvitationCode?: () => void
) => {
  const { push } = useFlow();
  return getCrewMenu(role, crewId, push, onReissueInvitationCode);
};
