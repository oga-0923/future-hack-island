// 開発者画面だけのビルド。公開用（npm run build）には、dev.html も src/dev も入らない
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({ base: './', plugins: [react()], build: { outDir: 'dist-dev', emptyOutDir: true, chunkSizeWarningLimit: 2500, rolldownOptions: { input: 'dev.html' } } });
