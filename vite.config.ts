import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { project } from './shared/project';

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const DEV_WORKER_ORIGIN = 'http://127.0.0.1:8787';

export function transformProjectMetadata(html: string, config: Pick<typeof project, 'documentTitle' | 'documentDescription'> = project) {
  return html
    .replace('__NEXORA_TITLE__', () => escapeHtml(config.documentTitle))
    .replace('__NEXORA_DESCRIPTION__', () => escapeHtml(config.documentDescription));
}

export function createDevelopmentProxy(target = DEV_WORKER_ORIGIN) {
  const configure: NonNullable<ProxyOptions['configure']> = proxy => {
    proxy.on('proxyReq', (proxyReq, request) => {
      const protocol = 'encrypted' in request.socket && request.socket.encrypted ? 'https:' : 'http:';
      // Only translate the Vite page's own Origin on the development hop.
      // Preserve foreign/null Origins and Fetch Metadata for the Worker to reject.
      if (request.headers.origin === `${protocol}//${request.headers.host}`) {
        proxyReq.setHeader('Origin', new URL(target).origin);
      }
    });
  };
  return { target, changeOrigin: true, configure };
}

export default defineConfig(({ command, isPreview, mode }) => ({
  root: 'client',
  optimizeDeps: { include: ['pdf-lib'] },
  plugins: [react(), tailwindcss(), {
    name: 'nexora-project-metadata',
    transformIndexHtml(html) {
      const output = transformProjectMetadata(html);
      if (mode !== 'pages' || command !== 'build') return output;
      return output.replace('<head>', `<head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; img-src 'self' data:" />`);
    },
  }],
  build: { outDir: '../dist/client', emptyOutDir: true },
  server: command === 'serve' && !isPreview ? { proxy: { '/api': createDevelopmentProxy() } } : undefined,
}));
