import { mychain } from '@mychain/sdk'
import '@mychain/sdk/local'
import { install, sayHello } from './hello'

const [name = 'World', wallet, chain] = Bun.argv.slice(2)
if (wallet) {
  console.log(await sayHello(await install(wallet, chain), name))
} else {
  const local = await mychain().local()
  if (local.status !== 'running') throw new Error(local.reason)
  try {
    console.log(await sayHello(await install(local.node), name))
  } finally { await local.node.close() }
}
