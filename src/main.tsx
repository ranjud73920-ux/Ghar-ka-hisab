import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __GKH_OFFLINE_READY__?: boolean;
    __GKH_APP_MOUNTED__?: boolean;
    Capacitor?: {
      isNativePlatform?: () => boolean;
    };
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<App />);
  window.__GKH_APP_MOUNTED__ = true;
}

const isNativeCapacitor =
  typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

// Register Progressive Web App Service Worker on web browsers (APK already bundles all assets offline)
if (!isNativeCapacitor && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onOfflineReady() {
        window.__GKH_OFFLINE_READY__ = true;
        window.dispatchEvent(new CustomEvent('gkh-offline-ready'));
      },
      onRegisteredSW(_swUrl, registration) {
        if (registration?.active) {
          window.__GKH_OFFLINE_READY__ = true;
          window.dispatchEvent(new CustomEvent('gkh-offline-ready'));
        }
      },
    });
  } catch {
    // Ignore Service Worker restrictions in private tabs or OEM browsers
  }
}
