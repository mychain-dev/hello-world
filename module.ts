import type { Application } from '@pritzlaff/nano-core'
import { app, greeting } from './provider'
import { greetingForm } from './view'

type Target = { app: Application; runtime: string; pod: string }
class GreetingView extends HTMLElement {
  #target?: Target
  #sub?: AsyncIterator<string>
  set target(value: Target | undefined) { this.#target = value; this.#connect() }
  get target() { return this.#target }
  connectedCallback() { this.#connect() }
  disconnectedCallback() { this.#stop() }
  #stop() {
    void this.#sub?.return?.()
    this.#sub = undefined
    this.replaceChildren()
  }
  #connect() {
    this.#stop()
    const target = this.target
    if (!target || !this.isConnected) return
    const client = target.app.runtime(target.runtime).get(greeting.interface, { pod: target.pod })
    const { form, output } = greetingForm(async name => { await client.greet(name) })
    this.append(form)
    const sub = this.#sub = client.changed()[Symbol.asyncIterator]()
    const follow = async () => {
      output.value = await client.message()
      while (this.#sub === sub) {
        const next = await sub.next()
        if (next.done) break
        output.value = next.value
      }
    }
    void follow().catch(error => { output.value = String(error) })
  }
}
export default app.provider
export const views = { 'hello/greeting': 'mychain-greeting' }
if (!customElements.get('mychain-greeting')) customElements.define('mychain-greeting', GreetingView)
