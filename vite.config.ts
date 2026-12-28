import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    // 资源来自本地 public/ 与 upstream 快照，构建时不做外网请求。
    chunkSizeWarningLimit: 1500,
  },
});
