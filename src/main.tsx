import { createRoot } from 'react-dom/client';
import { bootstrapApiLayer, maybeStartMswBrowser } from './lib/api/bootstrap.ts';
import App from './App.tsx';
import './index.css';

bootstrapApiLayer();
void maybeStartMswBrowser();

createRoot(document.getElementById('root')!).render(<App />);
