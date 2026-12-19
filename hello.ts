import { newKey, type Node } from '@mychain/sdk'
import { MyChain, type Wallet } from '@mychain/sdk/auth'
import type { ServiceChain } from '@mychain/sdk/service'
import { Greeting, greetingRequest } from './greeting'
export { Greeting, greetingRequest, sayHello } from './greeting'

export function requestGreeting(wallet: Node | Wallet | string, key = newKey(), chain?: string, fetch?: typeof globalThis.fetch) {
  return MyChain.auth(wallet, { ...greetingRequest, key, chain }, { fetch })
}

export async function install(wallet: Node | Wallet | string, chain?: string) {
  const result = await requestGreeting(wallet, newKey(), chain)
  if (result.status !== 'granted' || !result.contracts.greeting) throw new Error(result.error?.message ?? result.status)
  return result.contracts.greeting
}

export function installOnService(chain: ServiceChain, name = 'hello') {
  return Greeting.forChain(chain).install(name)
}
