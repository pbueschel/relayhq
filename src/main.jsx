import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { ThemeProvider } from '@/ds';
import { initStore, loadPersisted, update } from '@/store/store.js';
import { buildSeed } from '@/store/seed/index.js';
import './index.css';

/* Local edits win over the seed; the seed is the fallback and is never mutated. */
const persisted = loadPersisted();
initStore(persisted || buildSeed());

/* `?mc=1` before the hash switches the multi-company layer on, `?mc=0` off. It is
 * how the gates keep proving a layer the evaluation build hides (src/lib/tenancy.js). */
const mc = new URLSearchParams(window.location.search).get('mc');
if (mc === '1' || mc === '0') {
  update(s => ({ ...s, settings: { ...s.settings, multiCompany: mc === '1' } }));
}

/**
 * Signal to the headless render check that the app mounted and painted.
 *
 * NOT a double requestAnimationFrame. Under Chrome's headless virtual-time
 * mode a static page produces exactly one frame, so a second nested rAF never
 * runs and the signal never lands — which reads as "the view threw on mount"
 * when nothing is wrong. One frame to guarantee a paint, then a timeout, which
 * always fires.
 */
function ready() {
  document.documentElement.setAttribute('data-relayhq-ready', '1');
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
);

requestAnimationFrame(() => setTimeout(ready, 0));
