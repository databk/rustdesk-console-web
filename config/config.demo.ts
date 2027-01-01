import { defineConfig } from '@umijs/max';

const config: ReturnType<typeof defineConfig> = defineConfig({
  outputPath: 'dist-demo',
  history: { type: 'hash' },
  plugins: [require.resolve('../demo/plugin')],
  alias: {
    '@/features/web-client/worker/create-worker':
      require.resolve('../demo/worker.ts'),
  },
});

export default config;
