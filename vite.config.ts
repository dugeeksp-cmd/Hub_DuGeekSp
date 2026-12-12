import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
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
          const distDir = path.resolve(ROOT_DIR, 'dist');
          fs.mkdirSync(distDir, { recursive: true });

          // Remove artifact dummy se gerado pelo Rollup
          const distAssetsBundle = path.resolve(distDir, 'assets');
          if (fs.existsSync(distAssetsBundle)) {
            fs.rmSync(distAssetsBundle, { recursive: true, force: true });
          }

          // 1. Copia arquivos raiz essenciais (incluindo PHP e manual SDK)
          const filesToCopy = ['index.html', 'hub_upload_api.php', 'REQUISITOS_MODULO_HUB.md'];
          for (const rel of filesToCopy) {
            const src = path.resolve(ROOT_DIR, rel);
            const dst = path.resolve(distDir, rel);
            if (!fs.existsSync(src)) {
              throw new Error(`[vite-build] Arquivo obrigatório ausente na raiz: ${rel}`);
            }
            fs.mkdirSync(path.dirname(dst), { recursive: true });
            fs.copyFileSync(src, dst);
          }

          // 2. Copia integralmente core/, modulos/, uploads/ e src/assets/ para dist/
          const requiredDirs = ['core', 'modulos', 'uploads'];
          for (const relDir of requiredDirs) {
            const src = path.resolve(ROOT_DIR, relDir);
            const dst = path.resolve(distDir, relDir);
            if (!fs.existsSync(src)) {
              throw new Error(`[vite-build] Pasta obrigatória ausente: ${relDir}/`);
            }
            fs.mkdirSync(path.dirname(dst), { recursive: true });
            fs.cpSync(src, dst, { recursive: true, force: true });
          }

          const assetsSrc = path.resolve(ROOT_DIR, 'src/assets');
          if (fs.existsSync(assetsSrc)) {
            const assetsDst = path.resolve(distDir, 'src/assets');
            fs.mkdirSync(path.dirname(assetsDst), { recursive: true });
            fs.cpSync(assetsSrc, assetsDst, { recursive: true, force: true });
          }

          // 3. Garante uploads/.htaccess e valida integridade do pacote final dist/
          const requiredOutputs = [
            'index.html',
            'hub_upload_api.php',
            'REQUISITOS_MODULO_HUB.md',
            'uploads/.htaccess',
            'core/firebase-service.js',
            'core/hub-loader.js',
            'core/theme.css',
            'modulos/registry.json',
            'modulos/listar_modulos.php',
            'modulos/instalar_modulo.php',
          ];
          for (const outRel of requiredOutputs) {
            const outPath = path.resolve(distDir, outRel);
            if (!fs.existsSync(outPath)) {
              throw new Error(`[vite-build] Falha de integridade: "${outRel}" não foi copiado para dist/.`);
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
        '@': ROOT_DIR,
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
