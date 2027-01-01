import type { IApi } from '@umijs/max';
export default function demo(api: IApi) {
  api.addRuntimePlugin(() => [require.resolve('./runtime.tsx')]);
}
