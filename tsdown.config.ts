import { defineConfig } from 'tsdown'

export default defineConfig({
  deps: {
    neverBundle: ['semantic-release', /^@semantic-release\//],
    onlyBundle: false,
  },
  dts: false,
  entry: ['src/cli.ts'],
  format: 'esm',
  outDir: 'dist-cli',
  platform: 'node',
  sourcemap: false,
  target: 'node26',
})
