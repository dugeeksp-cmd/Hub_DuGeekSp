import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const VIRTUAL_ENTRY_ID = 'virtual:hub-plug-and-play-noop';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      {
        name: 'plug-and-play-static-builder',
        resolveId(id) {
          if (id === VIRTUAL_ENTRY_ID) {
            return `\0${VIRTUAL_ENTRY_ID}`;
          }
          return null;
        },
        load(id) {
          if (id === `\0${VIRTUAL_ENTRY_ID}`) {
            return 'export {};';
          }
          return null;
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          fs.mkdirSync(distDir, {recursive: true});

          // Remove artifact dummy se gerado
          const distAssetsBundle = path.resolve(distDir, 'assets');
          if (fs.existsSync(distAssetsBundle)) {
            fs.rmSync(distAssetsBundle, {recursive: true, force: true});
          }

          // Copia casca raiz e pastas modulares preservando 100% os caminhos relativos ./
          const filesToCopy = ['index.html', 'hub_upload_api.php', 'REQUISITOS_MODULO_HUB.md'];
          for (const rel of filesToCopy) {
            const src = path.resolve(__dirname, rel);
            const dst = path.resolve(distDir, rel);
            if (fs.existsSync(src)) {
              fs.copyFileSync(src, dst);
            }
          }

          const dirsToCopy = ['core', 'modulos', 'uploads', 'src/assets'];
          for (const relDir of dirsToCopy) {
            const src = path.resolve(__dirname, relDir);
            const dst = path.resolve(distDir, relDir);
            if (fs.existsSync(src)) {
              fs.mkdirSync(path.dirname(dst), {recursive: true});
              fs.cpSync(src, dst, {recursive: true, force: true});
            }
          }
        },
      },
    ],
    build: {
      emptyOutDir: true,
      rollupOptions: {
        input: VIRTUAL_ENTRY_ID,
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
