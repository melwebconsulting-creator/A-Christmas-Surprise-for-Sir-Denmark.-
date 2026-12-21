import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({command}) => {
  const rootDir = import.meta.dirname;
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'serve-and-copy-vanilla-files',
        resolveId(source) {
          if (
            source === 'three' ||
            source.startsWith('./vendor/three/') ||
            source.startsWith('/vendor/three/')
          ) {
            return {id: source, external: true};
          }
          return null;
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const cleanUrl = (req.url || '').split('?')[0];
            if (cleanUrl === '/admin' || cleanUrl === '/admin/') {
              req.url = '/admin/index.html';
              return next();
            }
            // Serve vanilla ES module wonderland3d.js raw so importmap + public/vendor/three/*
            // resolve natively in the browser, matching dist/ and GitHub Pages exactly.
            if (cleanUrl === '/wonderland3d.js') {
              const filePath = path.resolve(rootDir, 'wonderland3d.js');
              if (fs.existsSync(filePath)) {
                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
                res.setHeader('Cache-Control', 'no-store');
                res.end(fs.readFileSync(filePath));
                return;
              }
            }
            next();
          });
        },
        transformIndexHtml: {
          order: 'pre',
          handler(html) {
            if (command !== 'build') {
              return html;
            }
            // Temporarily hide classic/externalized vanilla module tag so Vite/Rolldown
            // doesn't try to resolve ./vendor/three/* from project root during build.
            return html.replace(
              '<script type="module" src="./wonderland3d.js"></script>',
              '<!--WONDERLAND3D_SCRIPT_PLACEHOLDER-->'
            );
          },
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          if (!fs.existsSync(distDir)) {
            return;
          }

          // Restore unbundled ES module tag in dist/index.html for exact dev/GitHub Pages parity
          const distIndex = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distIndex)) {
            const html = fs.readFileSync(distIndex, 'utf8');
            if (html.includes('<!--WONDERLAND3D_SCRIPT_PLACEHOLDER-->')) {
              fs.writeFileSync(
                distIndex,
                html.replace(
                  '<!--WONDERLAND3D_SCRIPT_PLACEHOLDER-->',
                  '<script type="module" src="./wonderland3d.js"></script>'
                ),
                'utf8'
              );
            }
          }

          // Preserve classic script.js, style.css, wonderland3d.js, and content.json in dist/
          for (const file of ['script.js', 'wonderland3d.js', 'style.css', 'content.json', 'config.json']) {
            const src = path.resolve(rootDir, file);
            if (fs.existsSync(src)) {
              fs.copyFileSync(src, path.resolve(distDir, file));
            }
          }

          // Copy admin directory for /admin route
          const adminSrc = path.resolve(rootDir, 'admin');
          const adminDist = path.resolve(distDir, 'admin');
          if (fs.existsSync(adminSrc)) {
            fs.cpSync(adminSrc, adminDist, {recursive: true, force: true});
          }

          // Preserve unbundled src/assets if present
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
