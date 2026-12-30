# How do I install a greeting on someone’s chain?

Use Bun 1.3.13. This directory is a standalone project. It has no workspace dependencies.

## Try it before publication

From the MyChain checkout, run `make clone APP=hello-world` and use `workspace/hello-world` for development. To verify the full release run the release test. It builds the packages, copies this directory outside the checkout and installs the local archives. It prints the temporary project path as **Standalone Hello World**.

```sh
bun --no-env-file test packages/d8a/test/pack.e2e.test.ts
```

In the printed directory run `bun run start Ada`. Keep the adjacent tarballs if you reinstall. After the matching MyChain release is on npm, copy this template anywhere and run the following commands there.

```sh
bun install
bun run check
bun run test
bun run start Ada
# Hello, Ada!
```

The browser entry imports `@mychain/sdk/auth/browser` for typed grants from a
wallet URL. It shares grant validation with `@mychain/sdk/auth` and leaves
local wallet and CLI support out of the browser bundle.

Run `bun run dev` for the browser form. Use a trusted wallet URL and approve
the requested methods. The build emits `dist/index.html`, `browser.js`,
`nano.json` and `module.js`. In Nano, wire `greeting.requested` to a host
handler that calls `sayHello` with an approved client and sends the returned
message to `greeting.display`. The host owns keys and grants.

For an existing dapp, copy just `greeting.ts` and `abi.ts` with
`@mychain/client`. Call `Greeting.forChain(serviceChain).install('hello')`
or `.open('hello')`. The wallet and service adapters live in `hello.ts`.

Each local CLI run starts a fresh in-memory EVM, automatically approves a one-hour session and closes the node afterwards. Edit Greeting.sol, then use `bun run generate` to regenerate the ABI, bytecode and runtime. Run the tests and commit the generated artifact.

## Give a new identity a personal chain

The hosted personal chain test in `hello.test.ts` starts separate wallet and hosting services.
The operator admits the new address and gives it one permit. Inside the owner's
`withSigner` callback, use the local wallet service, its vault and the hosting origin.

```ts
import { WalletDSL } from '@mychain/sdk/wallet'
import { installPersonal } from './personal'
import { sayHello } from './hello'

const wallet = await WalletDSL.getOrCreate(local.service, vault)
const id = crypto.randomUUID()
const { greeting } = await installPersonal(wallet, { base, account }, id)
console.log(await sayHello(greeting, 'Ada'))
```

Keep the same ID across retries. The test checks that a second call reuses the
same identity and contract with zero permits left. For the disk-backed version
see [the installed scenario](https://github.com/aaronp/mychain.dev/tree/master/examples/hello-world).

## Approve a hosted session

Use the wallet owner's `endpoint` (service base, account and optional in-process fetch), personal chain ID and previously installed Greeting from the last test. The callback represents a user's decision on a trusted wallet screen.

```ts
import { servicePermissions } from '@mychain/sdk/wallet'
import { newKey } from '@mychain/sdk'
import { requestGreeting, sayHello } from './hello'

const access = await servicePermissions(endpoint, id)
const wallet = access.wallet(async (request, site) => {
  if (!await confirmRequest(site, request, greeting.address)) return 'deny'
  return { contracts: { greeting: { use: greeting.address } } }
})
const appKey = newKey()
const grant = await requestGreeting(wallet, appKey, access.uri, endpoint.fetch)
if (grant.status === 'granted' && grant.contracts.greeting) {
  console.log(await sayHello(grant.contracts.greeting, 'Ada'))
  await access.revoke(appKey.address)
  console.log(await grant.check()) // { c1: 'revoked' }
}
```

Supply your own `confirmRequest` UI. Show the requesting site, methods, purpose, duration, chain and target before consent. To deploy a fresh instance, choose `{ deploy: true }` instead of `{ use: greeting.address }`. Keep the owner endpoint and `access` in the wallet. In this in-process example the site label is self-declared. For a separate browser app use the wallet popup flow below.

## Ask a user wallet

```sh
bun run start Ada "$WALLET_URL" "$CHAIN_URI"
```

Supply the HTTPS wallet URL and optionally a chain URI the wallet knows. The CLI uses the SDK loopback approval flow. The wallet can decline. The app requests only `greet` and `message` and keeps its session key in memory. A wallet grant limits this session. Anyone else with direct contract write access can replace the shared message. Use disposable data.

## Install on a service

Use a provisioned chain UUID and an authorised signing account from the host application. The SDK service must support named deployment and ABI storage.

```ts
import { service } from '@mychain/sdk/service'
import { installOnService, sayHello } from './hello'

const chain = await service.connectChain({ base, account }, id)
const hello = await installOnService(chain)
console.log(await sayHello(hello, 'Ada'))
```

The service test gives its disposable operator one permit, provisions a dedicated chain with `host.createChain({ id, name: 'greetings', permit: true })` and injects the in-memory host’s fetch function at this same boundary. It releases the chain after the example and checks the refund. It reopens the named contract and deploys a second instance that calls `readFrom(hello.address)` on-chain. A plain node RPC URL alone does not provide the service registry.

For Nano composition, expose `sayHello` as an action and publish its returned string to a display action. Keep signing in the action handler. The [Contact Network example](https://github.com/mychain-dev/contacts/blob/358b5dffed1c7f22ba53069c1687621930a4c9a9/pods.ts) wires a selection event to a focus action with `andThen`.

## Add the guide to a Nano app

`tutorial.ts` exports the same Greeting guide used by MyChain. It depends only
on `@mychain/dapp`. Its step descriptions, input and snippets provide the
UI content. The host supplies a command handler and the committed state.

```ts
import { tutorialRunner } from '@mychain/dapp'
import { greetingPanel, greetingTutorial } from './tutorial'

const panel = greetingPanel()
const app = Nano.app('hello').use({ chain, panel })
  .subscribe(chain.events.point.andThen(panel.actions.follow))

const runner = tutorialRunner(greetingTutorial, (command, state) =>
  studio.run({ ...command, expected: state.id }))
const result = await runner.run(await studio.status(), 'Ada')
```

Here the host supplies Nano, a chain pod emitting the SDK’s `chainPoint`
schema, and a Studio client. The panel’s `status()` returns the latest point,
and `changed()` follows updates including `null` on close. The guide needs
the chain ID, deployments and observations. A matching deployment or call
from Studio advances the guide too. Use `runner.next(state, input)`
for a single step. A command that fails should leave the previous state
intact. The standalone test exercises the subscriber without a browser.
