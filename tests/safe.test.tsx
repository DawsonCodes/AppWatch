// @vitest-environment jsdom
import { render } from 'preact';
import { useEffect } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { Safe } from '../src/components/Safe.tsx';

afterEach(() => vi.restoreAllMocks());

function Broken({ late = false }: { late?: boolean }) {
  useEffect(() => {
    throw new Error('late');
  }, []);
  if (!late) throw new Error('early');
  return <p>Fine at first</p>;
}

it.each([false, true])('goes on without what breaks (once it is there: %s)', async (late) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const root = document.createElement('div');
  await act(() =>
    render(
      <main>
        <h1>Page</h1>
        <Safe>
          <Broken late={late} />
        </Safe>
        <Safe instead="Sorry">
          <Broken late={late} />
        </Safe>
      </main>,
      root,
    ),
  );
  expect(root.textContent).toBe('PageSorry');
  expect(log).toHaveBeenCalledTimes(2);
});
