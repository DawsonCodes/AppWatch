import '@fontsource-variable/onest';
import '@fontsource-variable/geist-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/year.css';
import './styles/motion.css';
import './styles/paint.css';
import { render } from 'preact';
import { App } from './app.tsx';
import { LoadFailed } from './components/EmptyStates.tsx';
import { Safe } from './components/Safe.tsx';

const broken = (
  <main class="main">
    <LoadFailed
      title="Something went wrong"
      message="This page couldn’t be shown."
      onRetry={() => {
        // On the list, in case it is the page of one app that breaks.
        history.replaceState(null, '', location.pathname + location.search);
        location.reload();
      }}
    />
  </main>
);

const root = document.getElementById('app');
if (root) {
  render(
    <Safe instead={broken}>
      <App />
    </Safe>,
    root,
  );
}
