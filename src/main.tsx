import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Ensure preview/dev sessions never stay stuck on a cached dev service worker
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      registrations.forEach((registration) => {
        registration.unregister().catch(() => {});
      });
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
