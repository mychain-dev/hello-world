import { chainSubscriber, type Observation, type TutorialDefinition, type TutorialStep } from '@mychain/sdk/dapp'
import source from './Greeting.sol' with { type: 'text' }
import { abi } from './abi'

export const greetingPanel = () => chainSubscriber('hello.Greeting')
export type GreetingState = {
  id: string
  deployments: { name: string; address: string; abi?: string }[]
  observations: Observation[]
}

const expectedAbi = JSON.stringify(abi)
export const greetingTutorial: TutorialDefinition<GreetingState> = {
  id: 'greeting', title: 'Hello World',
  describe({ id, deployments, observations }, name) {
    const address = deployments.findLast(d => d.name === 'Greeting' && d.abi === expectedAbi)?.address ?? ''
    const last = (method: string) => observations.find(o => o.address === address && o.method === method)
    const write = last('greet'), read = last('message')
    const message = read?.value && (!write || read.height >= write.height) ? JSON.parse(read.value) as string : undefined
    const index = !id ? 0 : !address ? 1 : write ? message === undefined ? 4 : 5 : message === undefined ? 2 : 3
    const call = (method: string, args: string[], description: string): TutorialStep => ({
      command: { action: 'contract', request: { kind: 'call', address, method, args } },
      title: (method === 'greet' ? 'Send ' : 'Read ') + method + '()', description,
      snippet: 'const greeting = MyChain.at(' + JSON.stringify(address) + ')\nconsole.log(await greeting.contract.' +
        method + '(' + args.map(a => JSON.stringify(a)).join(', ') + '))',
    })
    const expected = write ? 'Hello, ' + JSON.parse(write.args)[0] + '!' : 'Hello, World!'
    const verified = message === expected
    return {
      index, output: message, complete: verified ? 'Greeting verified' : 'Greeting returned',
      summary: verified ? 'Find the deployment and greet transaction in Explorer.' : 'Compare the returned value with ' + expected,
      steps: [
        { command: { action: 'create' }, title: 'Create chain', description: 'Choose storage in Chain, then create it there or use Next.' },
        { command: { action: 'contract', file: 'Greeting.sol',
            request: { kind: 'deploy', code: String(source), name: 'Greeting', expectedAbi, args: [] } },
          title: 'Deploy Greeting', description: 'Edit Greeting.sol in Studio, then deploy it. Wallet can ask before each write.',
          snippet: 'const greeting = await MyChain.deploy(ctxt.contract.code)\nconsole.log(greeting.address)' },
        call('message', [], 'Read the initial greeting. Reads leave the block height unchanged.'),
        { ...call('greet', [name.trim()], 'Enter a name here, send the transaction and watch Explorer.'), input: 'Name' },
        call('message', [], 'Read the updated greeting directly from the chain.'),
      ],
    }
  },
}
