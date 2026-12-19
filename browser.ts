import { MyChain } from '@mychain/sdk/auth/browser'
import { newKey } from '@mychain/signer'
import { greetingRequest, sayHello } from './greeting'
import { greetingForm } from './view'

const wallet = document.querySelector('input')!
const { form, output } = greetingForm(async name => {
  const url = new URL(wallet.value)
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
    throw Error('Use HTTPS or localhost')
  const grant = await MyChain.auth(url.href, { ...greetingRequest, key: newKey() })
  if (!grant.contracts.greeting) throw Error(grant.error?.message ?? grant.status)
  output.value = await sayHello(grant.contracts.greeting, name)
})
form.querySelector('button')!.textContent = 'Greet via wallet ↗'
document.querySelector('main')!.append(form)
