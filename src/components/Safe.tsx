import type { ComponentChildren } from 'preact';
import { useErrorBoundary } from 'preact/hooks';

/** If something in here breaks, the rest of the page goes on without it. */
export function Safe({
  instead = null,
  children,
}: {
  instead?: ComponentChildren;
  children: ComponentChildren;
}) {
  const [error] = useErrorBoundary((problem) => console.error(problem));
  return <>{error ? instead : children}</>;
}
