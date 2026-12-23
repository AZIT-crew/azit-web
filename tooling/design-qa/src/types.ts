import type { Page } from 'playwright';

/**
 * 화면에서 요소를 찾는 방법이에요.
 * - text: 정확히 일치하는 텍스트
 * - textPattern: 정규식 문자열 (예: 글자 수 카운터 `^0/\\d+$`)
 * - role + name: 접근성 역할과 이름
 * - css: CSS 선택자
 */
export type ElementLocator =
  | { text: string }
  | { textPattern: string }
  | { role: 'button' | 'textbox' | 'heading' | 'link'; name: string }
  | { css: string };

export interface ElementSpec {
  locate: ElementLocator;
  /**
   * 어느 박스로 잴지 정해요.
   * - border(기본): 테두리 바깥 기준
   * - content: padding 안쪽 기준. 시안의 Auto Layout 간격이 padding에 들어간 경우에 써요
   */
  box?: 'border' | 'content';
}

/**
 * 차이를 누가 고칠지 정하는 분류예요.
 * - local: 이 화면의 스타일 파일에서 바로 고쳐요. 실패하면 종료 코드 1
 * - token: 디자인 시스템 토큰 차이라 이슈로 넘겨요
 * - component: 공용 컴포넌트 차이라 이슈로 넘겨요
 * - decision: 시안에 없는 요소 등 사람이 결정해야 해요
 */
export type CheckCategory = 'local' | 'token' | 'component' | 'decision';

interface CheckBase {
  /** 리포트에 보일 이름 */
  name: string;
  category: CheckCategory;
  /** 시안의 어느 노드에서 온 값인지, 계산 근거 등 */
  note?: string;
  /** 허용 오차(px). 기본 1 */
  tolerance?: number;
}

/** from 요소의 아래쪽 끝에서 to 요소의 위쪽 끝까지 세로 간격 */
export interface GapCheck extends CheckBase {
  type: 'gap';
  from: string;
  to: string;
  expected: number;
}

/** 계산된 CSS 값 (px 단위 숫자 또는 문자열) */
export interface StyleCheck extends CheckBase {
  type: 'style';
  target: string;
  property: string;
  expected: number | string;
}

export type Check = GapCheck | StyleCheck;

export interface Scenario {
  /** 파일 이름과 같게 써요. 예: schedule-create.location-open */
  name: string;
  description: string;
  figma: { fileKey: string; nodeId: string };
  route: string;
  /** 이 텍스트가 보이면 화면 준비가 끝났다고 봐요 */
  readyText: string;
  /** 시안과 같은 상태로 만드는 조작 (예: 아코디언 펼치기) */
  setup?: (page: Page) => Promise<void>;
  elements: Record<string, ElementSpec>;
  checks: Check[];
}

export const defineScenario = (scenario: Scenario): Scenario => scenario;
