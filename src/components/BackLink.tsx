import type { Route } from '../lib/route.ts';
import { VIEW_HREFS, yearHref } from '../lib/route.ts';
import { ArrowLeftIcon } from './Icons.tsx';

const APPS: Route = { page: 'list', view: 'apps' };

interface BackLinkProps {
  /** The page that this one was opened from, if a link can lead back there. */
  from: Route | null;
  /** Where it leads otherwise: to all apps, unless said otherwise. */
  otherwise?: Route;
  onBack: (event: MouseEvent) => void;
}

/** Back to where someone came from, by its name. */
export function BackLink({ from, otherwise = APPS, onBack }: BackLinkProps) {
  const to = from ?? otherwise;
  const [href, name] =
    to.page === 'year'
      ? [yearHref(to.year, to.day), `${to.year} in updates`]
      : to.page === 'list' && to.view === 'updates'
        ? [VIEW_HREFS.updates, 'All updates']
        : [VIEW_HREFS.apps, 'All apps'];
  return (
    <a class="back-link" href={href} onClick={onBack}>
      <ArrowLeftIcon size={16} /> {name}
    </a>
  );
}
