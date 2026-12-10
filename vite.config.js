import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();

function preserveLegacyContent() {
  return {
    name: 'preserve-legacy-content',
    closeBundle() {
      const outputDir = path.join(projectRoot, 'dist');
      const entries = fs.readdirSync(projectRoot, { withFileTypes: true });

      for (const entry of entries) {
        const source = path.join(projectRoot, entry.name);
        const destination = path.join(outputDir, entry.name);

        if (entry.isDirectory() && /^\d+(st|nd|rd|th) standard$/i.test(entry.name)) {
          fs.cpSync(source, destination, { recursive: true });
        } else if (entry.isFile() && entry.name.endsWith('.html') && entry.name !== 'index.html') {
          fs.copyFileSync(source, destination);
        }
      }

      for (const name of ['style.css', 'stylee.css', 'service-worker.js']) {
        const source = path.join(projectRoot, name);
        if (fs.existsSync(source)) fs.copyFileSync(source, path.join(outputDir, name));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), preserveLegacyContent()],
  server: {
    proxy: {
      '/api': {
        target: process.env.API_BACKEND_URL || 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});