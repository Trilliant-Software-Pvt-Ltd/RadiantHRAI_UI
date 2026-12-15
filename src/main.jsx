import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '@/app/App';
import { AppProviders } from '@/app/providers/AppProviders';
import { env, validateEnv } from '@/config/env';
import '@/index.css';

const missingConfig = validateEnv();
if (missingConfig.length) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <main className="status-page" role="alert">
        <h1>Application configuration unavailable</h1>
        <p>The application was not started because required public configuration is missing.</p>
      </main>
    </StrictMode>,
  );
} else {
  document.title = env.appName;

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}
