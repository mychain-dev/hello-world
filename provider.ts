import { Nano } from '@pritzlaff/nano-core'
import { Type } from 'typebox'
import { chainSubscriber } from '@mychain/dapp'

// The host owns approval and executes sayHello. Only public input and output cross Nano.
export const greeting = Nano.create('hello.Greeting')
  .state(() => ({ message: '' }))
  .emit('requested', Type.String())
  .emit('changed', Type.String())
  .action('greet', Type.String(), Type.Null(), async (name, { publish }) => {
    if (!name.trim()) throw Error('Enter a name')
    await publish('requested', name.trim())
    return null
  })
  .action('display', Type.String(), Type.Null(), async (message, { state, publish }) => {
    state.message = message
    await publish('changed', message)
    return null
  })
  .action('message', Type.String(), ({ state }) => state.message)

export const selection = chainSubscriber('hello.Selection')
export const app = Nano.app('hello').use({ greeting, selection })
