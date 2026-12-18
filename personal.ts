import { hosting } from '@mychain/bundle'
import { service } from '@mychain/sdk/service'
import type { WalletHandle } from '@mychain/sdk/wallet'
import { installOnService } from './hello'

/** Called by the wallet owner after admission. Keep the ID across provisioning retries. */
export async function installPersonal(wallet: WalletHandle, endpoint: Parameters<typeof service.connect>[0], id: string) {
  const client = await service.connect(endpoint)
  const { permits } = client.root.use(hosting)
  if (!permits) throw new Error('This service requires an onboarding code')
  const balance = async () => {
    const result = await permits.permits(client.address)
    if (result.status !== 'ok') throw new Error(result.reason)
    return result.value
  }
  const before = await balance()
  const chain = await client.createChain({ id, name: 'personal', permit: true })
  const after = await balance()
  await wallet.chains.rememberRemote(id, 'personal', endpoint)
  const identity = await wallet.identities.create('ada', { key: client.address, chain: id })
  const greeting = await installOnService(chain)
  return { identity, greeting, chain, before, after }
}
