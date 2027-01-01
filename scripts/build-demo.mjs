import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const path = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
await build({
  root: path('demo'),
  base: './',
  publicDir: false,
  configFile: false,
  envFile: false,
  resolve: { alias: { '@umijs/max': path('demo/intl.ts') } },
  build: {
    rollupOptions: {
      onwarn(warn, log) {
        if (warn.code !== 'MODULE_LEVEL_DIRECTIVE') log(warn);
      },
    },
    outDir: path('dist-demo'),
    emptyOutDir: true,
    reportCompressedSize: false,
  },
  plugins: [
    {
      name: 'demo-boundary',
      generateBundle() {
        for (const id of this.getModuleIds()) {
          const file = id.replaceAll('\\', '/');
          if (file.includes('/node_modules/')) continue;
          if (
            file.startsWith(path('src/').replaceAll('\\', '/')) &&
            !file.includes('/src/locales/') &&
            !file.endsWith('/src/pages/dashboard/DashboardContent.tsx')
          )
            this.error(`Unexpected application code in demo: ${file}`);
        }
      },
    },
  ],
});
