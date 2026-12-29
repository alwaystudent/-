import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { I18nProvider } from './i18n';
import './index.css';

// Defer offline service worker registration until after initial render settles
const scheduleSW = () => {
  window.setTimeout(() => {
    try {
      registerSW({ immediate: true });
    } catch {
      // Older browsers without full service worker support continue normally
    }
  }, 1500);
};

if (document.readyState === 'complete') {
  scheduleSW();
} else {
  window.addEventListener('load', scheduleSW, { once: true });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <I18nProvider>
      <App />
    </I18nProvider>
  </ErrorBoundary>
);
