import { newKey, sol, type Node } from '@mychain/sdk'
import { MyChain, type Wallet } from '@mychain/sdk/auth'
import type { ServiceChain } from '@mychain/sdk/service'
import source from './Greeting.sol' with { type: 'text' }
import { abi } from './abi'

const compiled = await sol(String(source), { abi })
if (compiled.status !== 'ok') throw new Error(JSON.stringify(compiled))
export const Greeting = compiled.type

export const greetingRequest = {
  app: { name: 'hello-world' }, expiresIn: '1h',
  contracts: { greeting: Greeting.request({ purpose: 'Save your greeting', allow: ['greet', 'message'] }) },
}

export function requestGreeting(wallet: Node | Wallet | string, key = newKey(), chain?: string, fetch?: typeof globalThis.fetch) {
  return MyChain.auth(wallet, { ...greetingRequest, key, chain }, { fetch })
}

export async function install(wallet: Node | Wallet | string, chain?: string) {
  const result = await requestGreeting(wallet, newKey(), chain)
  if (result.status !== 'granted' || !result.contracts.greeting) throw new Error(result.error?.message ?? result.status)
  return result.contracts.greeting
}

export function installOnService(chain: ServiceChain, name = 'hello') {
  return chain.deploy({ name, artifact: Greeting })
}

export async function sayHello(client: Awaited<ReturnType<typeof install>>, name: string) {
  const write = await client.greet(name)
  if (write.status !== 'mined') throw new Error(write.status)
  const read = await client.message()
  if (read.status !== 'ok') throw new Error(read.status)
  return read.value
}
