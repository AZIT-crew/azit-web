import { defineScenario } from '../src/types.ts';

/**
 * 시안 값은 Figma get_design_context 결과(노드 694:913)에서 가져왔어요.
 * 시안의 Auto Layout 간격은 요소 박스 사이 거리라서,
 * 코드에서 간격이 padding으로 구현된 아코디언 헤더는 content 박스로 재요.
 */
export default defineScenario({
  name: 'schedule-create.location-open',
  description: '일정 등록하기 화면, 집합 장소 항목을 펼친 상태',
  figma: { fileKey: 'lOTDNI1prQLhR0kWotSxux', nodeId: '694:913' },
  route: '/schedule/create',
  readyText: '런 종류',
  setup: async (page) => {
    await page.getByRole('button', { name: '집합 장소', exact: true }).click();
    await page.locator('#schedule-location').waitFor();
  },
  elements: {
    runTypeChip: { locate: { text: '정기런' } },
    titleLabel: { locate: { text: '런 타이틀' } },
    titleCounter: { locate: { textPattern: '^0/\\d+$' } },
    dateTimeHeader: {
      locate: { role: 'button', name: '날짜 및 시간' },
      box: 'content',
    },
    locationHeader: {
      locate: { role: 'button', name: '집합 장소' },
      box: 'content',
    },
    locationInput: { locate: { css: '#schedule-location' } },
    mapSearchButton: { locate: { role: 'button', name: '지도에서 찾기' } },
    goalHeader: { locate: { role: 'button', name: '목표' }, box: 'content' },
    detailLabel: { locate: { text: '상세 정보' } },
  },
  checks: [
    {
      type: 'gap',
      name: '런 종류 칩 → 런 타이틀',
      category: 'local',
      from: 'runTypeChip',
      to: 'titleLabel',
      expected: 12,
      note: '694:923 gap 12',
    },
    {
      type: 'gap',
      name: '타이틀 영역 → 첫 항목(날짜 및 시간)',
      category: 'local',
      from: 'titleCounter',
      to: 'dateTimeHeader',
      expected: 28,
      note: '694:921 gap 28',
    },
    {
      type: 'gap',
      name: '첫 항목 → 다음 항목 (구분선 포함)',
      category: 'local',
      from: 'dateTimeHeader',
      to: 'locationHeader',
      expected: 33,
      note: '694:934 gap 16 + 구분선 1 + gap 16',
    },
    {
      type: 'gap',
      name: '펼친 항목 헤더 → 장소 입력칸',
      category: 'local',
      from: 'locationHeader',
      to: 'locationInput',
      expected: 12,
      note: '694:942 gap 12',
    },
    {
      type: 'gap',
      name: '펼친 항목 마지막 요소 → 다음 항목 (구분선 포함)',
      category: 'local',
      from: 'mapSearchButton',
      to: 'goalHeader',
      expected: 41,
      note: '694:941 gap 24 + 구분선 1 + 694:934 gap 16. 시안의 마지막 요소는 입력칸이지만 코드는 지도 버튼',
    },
    {
      type: 'style',
      name: '장소 입력칸 왼쪽 안쪽 여백',
      category: 'local',
      target: 'locationInput',
      property: 'padding-left',
      expected: 12,
      note: '694:948 px 12',
    },
    {
      type: 'style',
      name: '장소 입력칸 아이콘과 글자 간격',
      category: 'local',
      target: 'locationInput',
      property: 'column-gap',
      expected: 6,
      note: '694:948 gap 6',
    },
    {
      type: 'style',
      name: '런 종류 칩 모서리 둥글기',
      category: 'component',
      target: 'runTypeChip',
      property: 'border-radius',
      expected: 10,
      note: '694:928 rounded 10. 디자인 시스템 Chip',
    },
    {
      type: 'style',
      name: '항목 라벨 굵기 (B2)',
      category: 'token',
      target: 'detailLabel',
      property: 'font-weight',
      expected: 500,
      note: '시안 B2 = Pretendard Medium. 코드 typography.body.b2',
    },
    {
      type: 'style',
      name: '"지도에서 찾기" 버튼 존재',
      category: 'decision',
      target: 'mapSearchButton',
      property: 'display',
      expected: 'none',
      note: '시안 694:942에는 이 버튼이 없어요. 장소 입력칸을 진입점으로 바꿀지 결정 필요',
    },
  ],
});
