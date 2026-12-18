import { sol } from '@mychain/sdk'

const result = await sol(await Bun.file(import.meta.dir + '/Greeting.sol').text())
if (result.status !== 'ok') throw new Error(JSON.stringify(result))
await Bun.write(import.meta.dir + '/abi.ts', 'export const abi = ' + JSON.stringify(result.type.abi, null, 2) + ' as const\n')
