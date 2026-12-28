import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/500.css';
import '@fontsource/noto-sans-bengali/600.css';
import '@fontsource/noto-sans-bengali/700.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/500.css';
import '@fontsource/noto-sans-arabic/600.css';
import '@fontsource/noto-sans-arabic/700.css';
import '@fontsource-variable/manrope';
import '@fontsource/amiri/400.css';
import '@fontsource/noto-naskh-arabic/400.css';
import './index.css';
import './redesign.css';
import App from './App';
import { listenForInstall } from './hooks/useInstall';

// After an update the old page may ask for files that are gone: reload once to pick up the new version.
window.addEventListener('vite:preloadError', () => {
  if (Date.now() - Number(sessionStorage.getItem('falah-reload') ?? 0) < 60000) return;
  sessionStorage.setItem('falah-reload', String(Date.now()));
  window.location.reload();
});

listenForInstall();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
