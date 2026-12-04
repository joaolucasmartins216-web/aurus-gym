import { createRoot } from 'react-dom/client';
// Fontes empacotadas no app (funcionam offline no APK).
import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/700.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import App from './App.tsx';
import { initDataLayer } from './data';
import './index.css';

// Restaura os dados salvos ANTES de desenhar a tela (evita que valores padrão
// sobrescrevam o backup nativo do Android).
initDataLayer().finally(() => {
  createRoot(document.getElementById('root')!).render(<App />);
});
