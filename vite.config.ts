import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// GitHub Pages（https://<org>.github.io/strike-x/）で配信するため相対パスで出力する
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
  },
});
