import '@fontsource-variable/inter';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './app/defaults.css';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.jsx';

createRoot(document.getElementById('root')).render(<App />);

if ('serviceWorker' in navigator && window.isSecureContext && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js');
}
