import { buildProvider } from '@mychain/dapp/build'
await buildProvider(import.meta.dir, 'hello', ['dist'])
await Bun.build({ entrypoints: ['./browser.ts'], target: 'browser', minify: true, outdir: 'dist' })
await Bun.write('dist/index.html', Bun.file('index.html'))
