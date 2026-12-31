import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { I18nProvider } from './i18n';
import './index.css';

// Defer offline service worker registration until after initial render settles
const scheduleSW = () => {
  if (
    typeof window === 'undefined' ||
    typeof navigator === 'undefined' ||
    !('serviceWorker' in navigator) ||
    window.isSecureContext === false
  ) {
    return;
  }
  window.setTimeout(() => {
    try {
      registerSW({
        immediate: true,
        onRegisterError() {
          // Ignore registration errors on older Android WebView / Chrome builds
        },
      });
    } catch {
      // Older browsers without full service worker support continue normally
    }
  }, 2500);
};

if (document.readyState === 'complete') {
  scheduleSW();
} else {
  window.addEventListener('load', scheduleSW, { once: true });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ErrorBoundary>
  );
}
