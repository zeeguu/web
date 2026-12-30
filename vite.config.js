import { defineConfig, transformWithEsbuild } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import path from 'path';
import fs from 'fs';

export default defineConfig(({ mode }) => ({
  plugins: [
    // Custom plugin to handle JSX in .js files (CRA compatibility)
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!id.match(/src\/.*\.js$/)) return null;
        return transformWithEsbuild(code, id, {
          loader: 'jsx',
          jsx: 'automatic',
        });
      },
    },
    react({
      babel: {
        plugins: ['babel-plugin-styled-components'],
      },
    }),
    svgr(),
    // Mirror nginx's `try_files $uri $uri/ /index.html` for static pages under
    // public/ (e.g. /privacy -> /privacy/, /connectors -> /connectors/) so they
    // don't fall through to the SPA index.html in local dev/preview.
    {
      name: 'redirect-public-subdirs',
      configureServer(server) {
        const publicDir = path.resolve(__dirname, 'public');
        server.middlewares.use((req, res, next) => {
          const url = req.url?.split('?')[0];
          if (url && !url.startsWith('//') && !url.endsWith('/') && !path.extname(url)) {
            const indexPath = path.resolve(publicDir, url.replace(/^\/+/, ''), 'index.html');
            if (indexPath.startsWith(publicDir + path.sep) && fs.existsSync(indexPath)) {
              const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
              res.writeHead(301, { Location: `${url}/${query}` });
              res.end();
              return;
            }
          }
          next();
        });
      },
      configurePreviewServer(server) {
        const buildDir = path.resolve(__dirname, 'build');
        server.middlewares.use((req, res, next) => {
          const url = req.url?.split('?')[0];
          if (url && !url.startsWith('//') && !url.endsWith('/') && !path.extname(url)) {
            const indexPath = path.resolve(buildDir, url.replace(/^\/+/, ''), 'index.html');
            if (indexPath.startsWith(buildDir + path.sep) && fs.existsSync(indexPath)) {
              const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
              res.writeHead(301, { Location: `${url}/${query}` });
              res.end();
              return;
            }
          }
          next();
        });
      },
    }
  ],

  optimizeDeps: {
    force: true,
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },

  // Development server settings
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/zeeguu-api': {
        target: 'https://api.zeeguu.org',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/zeeguu-api/, ''),
      },
    },
  },

  // Build settings
  build: {
    outDir: 'build',
    chunkSizeWarningLimit: 1000, // KB - our main bundle is ~779 KB
    rollupOptions: {
      output: {
        entryFileNames: 'static/js/[name].[hash].js',
        chunkFileNames: 'static/js/[name].[hash].chunk.js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) {
            return 'static/css/[name].[hash][extname]';
          }
          return 'static/media/[name].[hash][extname]';
        },
        manualChunks: {
          // React core
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          // Material UI (large) - includes emotion as peer dep
          'vendor-mui': ['@mui/material', '@mui/icons-material'],
          // Rich text editor
          'vendor-tiptap': ['@tiptap/react', '@tiptap/starter-kit', '@tiptap/extension-link'],
          // Error tracking
          'vendor-sentry': ['@sentry/react'],
          // UI primitives
          'vendor-radix': ['@radix-ui/react-dialog', '@radix-ui/react-tooltip', '@radix-ui/react-accordion'],
          // Note: emotion and styled-components left out - splitting them causes runtime errors
        }
      }
    },
    sourcemap: process.env.GENERATE_SOURCEMAP !== 'false'
  },

  // Resolve settings
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },

  // Define global constants (replaces process.env)
  define: {
    // For libraries that check process.env.NODE_ENV
    'process.env.NODE_ENV': JSON.stringify(mode)
  },

  // Test configuration
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./test/setup.js'],
    // Node 25 has a localStorage of its own, which hides jsdom's
    poolOptions: { forks: { execArgv: ['--no-experimental-webstorage'] } },
    include: [
      'test/**/*.{spec,test}.{js,jsx,ts,tsx}',
      'src/**/__tests__/**/*.{js,jsx,ts,tsx}',
      'src/**/*.{spec,test}.{js,jsx,ts,tsx}'
    ]
  }
}));
