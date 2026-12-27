import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { crewQueries } from '@/features/Crew/api/queries';

/**
 * 크루 멤버 목록 (무한 스크롤).
 * 첫 페이지 에러는 AsyncBoundary가 받고,
 * 다음 페이지 에러는 기존 목록을 유지한 채 isFetchNextPageError로 안내한다.
 */
export function useCrewMembers(crewId: number) {
  const query = useSuspenseInfiniteQuery(crewQueries.crewMembersQuery(crewId));
  const members = query.data.pages.flatMap(
    (page) =>
      page.result?.content?.map((member) => ({
        id: member.id ?? 0,
        memberId: member.memberId ?? member.id ?? 0,
        nickname: member.nickname ?? '',
        profileImageUrl: member.profileImageUrl ?? '',
        role: member.role ?? 'MEMBER',
        joinedDate: member.joinedDate ?? '',
      })) ?? []
  );
  return {
    ...query,
    members,
    totalCount: query.data.pages[0]?.result?.totalCount ?? members.length,
  };
}
