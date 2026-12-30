import { contract, type AllowedClient } from '@mychain/client'
import { artifact } from './abi'

export const Greeting = contract(artifact)
export const greetingRequest = {
  app: { name: 'hello-world' }, expiresIn: '1h',
  contracts: { greeting: Greeting.request({ purpose: 'Save your greeting', allow: ['greet', 'message'] }) },
}

export async function sayHello(client: AllowedClient<typeof greetingRequest.contracts.greeting>, name: string) {
  const write = await client.greet(name)
  if (write.status !== 'mined') throw new Error(write.status)
  const read = await client.message()
  if (read.status !== 'ok') throw new Error(read.status)
  return read.value
}
