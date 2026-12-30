import { WalletDSL, servicePermissions } from '@mychain/sdk/wallet'
import { KeyVault } from '@mychain/wallet'
import { installPersonal } from './personal'
import { expect, test } from 'bun:test'
import { mychain, newKey } from '@mychain/sdk'
import '@mychain/sdk/local'
import { autoApprove } from '@mychain/sdk/auth'
import { service } from '@mychain/sdk/service'
import { memorySlots } from '@mychain/browser'
import { DeploymentDSL } from '@mychain/browser/start'
import { abi } from './abi'
import { hosting } from '@mychain/bundle'
import { Greeting, install, installOnService, requestGreeting, sayHello } from './hello'

test('a wallet can decline or grant a session on the in-memory chain', async () => {
  const local = await mychain().local()
  if (local.status !== 'running') throw new Error(local.reason)
  try {
    await expect(install(autoApprove({ chain: local.node, decline: ['greeting'] }))).rejects.toThrow(/declined/i)
    expect(await sayHello(await install(local.node), 'Ada')).toBe('Hello, Ada!')
  } finally { await local.node.close() }
})

test('a service reuses a named installation and another contract reads it', async () => {
  const account = newKey()
  const host = await service.create({ slots: await memorySlots(), operator: account, bundles: [hosting] })
  try {
    const { permits } = host.root.use(hosting)
    if (!permits) throw new Error('Expected a permit ledger')
    await permits.setPermits(account.address, 1)
    const id = crypto.randomUUID()
    await host.createChain({ id, name: 'greetings', permit: true })
    const chain = await service.connectChain({ base: host.base, account, fetch: host.fetch }, id)
    const first = await installOnService(chain)
    expect(await sayHello(first, 'Grace')).toBe('Hello, Grace!')
    expect((await Greeting.forChain(chain).open('hello')).address).toBe(first.address)
    expect((await installOnService(chain)).address).toBe(first.address)
    const second = await installOnService(chain, 'reader')
    expect(await second.readFrom(first.address)).toMatchObject({ status: 'ok', value: 'Hello, Grace!' })
    await host.provisioning.release(id)
    expect(await permits.permits(account.address)).toMatchObject({ value: 1 })
  } finally { await host.close() }
})

test('the starter compiles the same contract and returns typed Daisy methods', async () => {
  const host = await service.create({ slots: await memorySlots(), operator: newKey(), bundles: [hosting] })
  try {
    const chain = await host.chain('root')
    const source = await Bun.file(import.meta.dir + '/Greeting.sol').text()
    const greeting = await DeploymentDSL.forChain(chain).deploy(source, { abi })
    expect(await sayHello(greeting, 'Lin')).toBe('Hello, Lin!')
  } finally { await host.close() }
})

test('the wallet selects a hosted personal chain and a retry reuses its grant and Greeting', async () => {
  const vault = KeyVault.inMemory()
  const key = await vault.generate()
  const host = await service.create({ slots: await memorySlots(), operator: newKey(), bundles: [hosting] })
  try {
    const admin = host.root.use(hosting)
    await admin.members.add(key)
    await admin.permits!.setPermits(key, 1)
    await (await vault.resolve(key, 'Install Greeting')).withSigner(async account => {
      const local = await service.create({ slots: await memorySlots(), operator: account, bundles: [hosting] })
      try {
        const wallet = await WalletDSL.getOrCreate(local.service, vault)
        const endpoint = { base: 'http://host.test', account, fetch: host.fetch }
        const id = crypto.randomUUID()
        const first = await installPersonal(wallet, endpoint, id)
        expect([first.before, first.after]).toEqual([1, 0])
        expect((await first.identity.chains.list()).defaultId).toBe(id)
        const again = await installPersonal(wallet, endpoint, id)
        expect(again.greeting.address).toBe(first.greeting.address)
        expect(again.identity.ref).toEqual(first.identity.ref)
        expect([again.before, again.after]).toEqual([0, 0])
        const access = await servicePermissions(endpoint, id)
        const appKey = newKey()
        const approval = access.wallet(async () => ({ contracts: { greeting: { use: first.greeting.address } } }))
        const grant = await requestGreeting(approval, appKey, access.uri, host.fetch)
        expect(await grant.check()).toEqual({ c1: 'valid' })
        expect(await sayHello(grant.contracts.greeting!, 'Ada')).toBe('Hello, Ada!')
        await access.revoke(appKey.address)
        expect(await grant.check()).toEqual({ c1: 'revoked' })
      } finally { await local.close() }
    })
  } finally { vault.lock(); await host.close() }
}, 15_000)

import { greetingPanel, greetingTutorial } from './tutorial'
import { tutorialCommand } from '@mychain/dapp'

test('the tutorial follows a Nano checkpoint and prepares the next command', async () => {
  const panel = await greetingPanel().deploy()
  try {
    const point = { uri: 'local:hello', height: 0 }
    await panel.follow(point)
    expect(await panel.status()).toEqual(point)
    const guide = greetingTutorial.describe({ id: 'hello', observations: [], deployments: [] }, 'Ada')
    expect(tutorialCommand(guide.steps[guide.index]!).request?.kind).toBe('deploy')
    await panel.follow(null)
    expect(await panel.status()).toBeNull()
  } finally { await panel.app.close() }
})

import { greeting } from './provider'

test('Nano sends a public request and displays the host-approved result', async () => {
  const local = await mychain().local()
  if (local.status !== 'running') throw Error(local.reason)
  const panel = await greeting.deploy()
  try {
    const requests = panel.requested()[Symbol.asyncIterator]()
    const next = requests.next()
    await panel.greet('Ada')
    const event = await next
    if (event.done) throw Error('Missing greeting request')
    await panel.display(await sayHello(await install(local.node), event.value))
    expect(await panel.message()).toBe('Hello, Ada!')
    await requests.return?.()
  } finally {
    await panel.app.close()
    await local.node.close()
  }
})
