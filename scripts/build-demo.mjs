import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
execFileSync(
  process.execPath,
  [require.resolve('@umijs/max/bin/max.js'), 'build'],
  {
    stdio: 'inherit',
    env: { ...process.env, UMI_ENV: 'demo', REACT_APP_PUBLIC_PATH: '/' },
  },
);
copyFileSync('demo/bootstrap.js', 'dist-demo/demo-bootstrap.js');
const file = 'dist-demo/index.html';
const html = readFileSync(file, 'utf8');
if (!html.includes('<head>')) throw Error('No Umi document head');
writeFileSync(
  file,
  html.replace(
    '<head>',
    `<head>
<meta charset="utf-8">
<meta name="console-demo" content="true">
<meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; manifest-src 'self'; worker-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'">
<script src="/demo-bootstrap.js"></script>`,
  ),
);

for (const name of readdirSync('dist-demo').filter((file) =>
  file.endsWith('.css'),
)) {
  const path = `dist-demo/${name}`;
  const css = readFileSync(path, 'utf8');
  if (css.includes('mdn.alipayobjects.com'))
    writeFileSync(
      path,
      css.replace(/@font-face\s*\{[^}]*mdn\.alipayobjects\.com[^}]*\}/g, ''),
    );
}
