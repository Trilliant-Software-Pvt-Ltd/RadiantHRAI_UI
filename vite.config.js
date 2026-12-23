import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function developmentGateway(mode) {
  if (mode !== 'development') return;
  const env = loadEnv(mode, process.cwd());
  const base = env.VITE_API_BASE_URL_LOGIN || env.VITE_API_BASE_URL;
  if (!base?.startsWith('https://')) return;

  return {
    '/api/': {
      target: new URL(base).origin,
      changeOrigin: true,
      secure: true,
      bypass(req) {
        const { host, origin, cookie } = req.headers;
        if (
          !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
          (origin && origin !== `http://${host}` && origin !== `https://${host}`) ||
          (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
        ) {
          return false;
        }

        // Never forward cookies belonging to other localhost applications.
        delete req.headers.cookie;
        const session = cookie
          ?.split(/;\s*/)
          .find((part) => part.startsWith('__Secure-RadiantSession='));
        if (session && req.url.startsWith('/api/auth/')) req.headers.cookie = session;
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: { proxy: developmentGateway(mode) },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        redirect: fileURLToPath(new URL('./redirect.html', import.meta.url)),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    include: ['tests/**/*.test.{js,jsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
  },
}));
