import { sol } from '@mychain/daisy'

const source = await Bun.file(import.meta.dir + '/Greeting.sol').text()
const result = await sol(source)
if (result.status !== 'ok') throw new Error(JSON.stringify(result))
const { abi, bytecode, runtime } = result.type
await Bun.write(import.meta.dir + '/abi.ts', '// Generated from Greeting.sol by bun run generate.\n' +
  'export const abi = ' + JSON.stringify(abi, null, 2) + ' as const\n' +
  'export const artifact = { name: "Greeting", abi, ...' + JSON.stringify({ bytecode, runtime, source }, null, 2) + ' as const } as const\n')
