import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {viteSingleFile} from 'vite-plugin-singlefile';
import path from 'node:path';

// Build menghasilkan SATU file ../kelas.html (JS/CSS/logo inline) yang bisa dibuka dari Finder.
export default defineConfig({
  plugins: [react(), viteSingleFile({removeViteModuleLoader: true})],
  build: {
    outDir: path.resolve(__dirname, '..'),
    emptyOutDir: false,
    rollupOptions: {input: path.resolve(__dirname, 'kelas.html')},
  },
});
