import type { Locator, Page } from 'playwright';

import type { ElementLocator, ElementSpec } from './types.ts';

export interface Measured {
  top: number;
  bottom: number;
  left: number;
  right: number;
  styles: Record<string, string>;
}

const toLocator = (page: Page, locate: ElementLocator): Locator => {
  if ('text' in locate) return page.getByText(locate.text, { exact: true });
  if ('textPattern' in locate)
    return page.getByText(new RegExp(locate.textPattern));
  if ('role' in locate)
    return page.getByRole(locate.role, { name: locate.name, exact: true });
  return page.locator(locate.css);
};

const describe = (locate: ElementLocator): string => JSON.stringify(locate);

/**
 * 요소의 위치와 계산된 스타일을 재요.
 * 같은 조건의 요소가 여러 개면 어느 걸 비교하는지 모호하므로 실패로 처리해요.
 */
export const measureElement = async (
  page: Page,
  spec: ElementSpec,
  styleProps: string[]
): Promise<Measured> => {
  const locator = toLocator(page, spec.locate);
  const count = await locator.count();
  if (count !== 1) {
    throw new Error(
      `${describe(spec.locate)}에 해당하는 요소가 ${count}개예요. 정확히 1개여야 해요.`
    );
  }

  return locator.evaluate(
    (el, { box, props }) => {
      const rect = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const px = (v: string) => parseFloat(v) || 0;
      const inset =
        box === 'content'
          ? {
              top: px(cs.paddingTop) + px(cs.borderTopWidth),
              bottom: px(cs.paddingBottom) + px(cs.borderBottomWidth),
              left: px(cs.paddingLeft) + px(cs.borderLeftWidth),
              right: px(cs.paddingRight) + px(cs.borderRightWidth),
            }
          : { top: 0, bottom: 0, left: 0, right: 0 };
      const styles: Record<string, string> = {};
      for (const p of props) styles[p] = cs.getPropertyValue(p);
      return {
        top: rect.top + window.scrollY + inset.top,
        bottom: rect.bottom + window.scrollY - inset.bottom,
        left: rect.left + inset.left,
        right: rect.right - inset.right,
        styles,
      };
    },
    { box: spec.box ?? 'border', props: styleProps }
  );
};
