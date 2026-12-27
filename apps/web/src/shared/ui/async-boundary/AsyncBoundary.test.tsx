import {
  QueryClient,
  QueryClientProvider,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AsyncBoundary } from './AsyncBoundary';

let root: Root;
let container: HTMLDivElement;
let client: QueryClient;

const fetchItem = vi.fn<() => Promise<string>>();

function Item() {
  const { data } = useSuspenseQuery({ queryKey: ['item'], queryFn: fetchItem });
  return <p>{data}</p>;
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function render(
  errorFallback: Parameters<typeof AsyncBoundary>[0]['errorFallback']
) {
  act(() => {
    root.render(
      <QueryClientProvider client={client}>
        <AsyncBoundary
          suspenseFallback={<p>로딩</p>}
          errorFallback={errorFallback}
        >
          <Item />
        </AsyncBoundary>
      </QueryClientProvider>
    );
  });
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  container.remove();
  vi.resetAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AsyncBoundary', () => {
  it('조회 중에는 suspenseFallback, 성공하면 children을 그린다', async () => {
    fetchItem.mockResolvedValue('데이터');
    render(<p>에러</p>);
    expect(container.textContent).toBe('로딩');

    await flush();
    expect(container.textContent).toBe('데이터');
  });

  it('조회 에러를 errorFallback으로 받는다', async () => {
    fetchItem.mockRejectedValue(new Error('실패'));
    render(<p>에러</p>);
    await flush();

    expect(container.textContent).toBe('에러');
  });

  it('reset을 호출하면 실패한 쿼리를 다시 요청해 children을 그린다', async () => {
    fetchItem.mockRejectedValueOnce(new Error('실패'));
    fetchItem.mockResolvedValueOnce('재시도 성공');
    render(({ reset }) => (
      <button type="button" onClick={reset}>
        다시 시도
      </button>
    ));
    await flush();
    expect(container.textContent).toBe('다시 시도');

    await act(async () => {
      container.querySelector('button')?.click();
    });
    await flush();

    expect(fetchItem).toHaveBeenCalledTimes(2);
    expect(container.textContent).toBe('재시도 성공');
  });
});
