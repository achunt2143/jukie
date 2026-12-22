import { duyoViews } from '@duyojs/duyo/views/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * `vite --mode mock` runs the app against a stand-in for MusicKit (dev/mock-musickit.js), so
 * every screen can be tried without an Apple Music account or a developer token.
 */
function mockMusicKit(): Plugin {
  return {
    name: 'jukie-mock-musickit',
    transformIndexHtml: (html) =>
      html.replace(/<script src="https:\/\/js-cdn\.music\.apple\.com[^>]*><\/script>/, '<script src="/dev/mock-musickit.js"></script>'),
  };
}

export default defineConfig(({ mode }) => ({
  // @duyojs/duyo ships TypeScript/TSX source, so the app compiles it with its own settings.
  esbuild: { jsx: 'automatic' },
  plugins: [
    // Validates every *.view.json and keeps its generated types (*.view.gen.ts) current.
    duyoViews(),
    ...(mode === 'mock' ? [mockMusicKit()] : []),
  ],
  // @duyojs/duyo ships TSX source that imports React, and Vite only finds that out once the
  // page is running. Listing what it needs makes the first load a working one.
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-icons/md', 'remochi'],
  },
  define: mode === 'mock' ? { 'import.meta.env.VITE_MUSICKIT_DEV_TOKEN': JSON.stringify('mock-token') } : {},
  server: { port: 5174 },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/__tests__/setup.ts'],
  },
}));
