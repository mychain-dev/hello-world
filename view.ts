export function greetingForm(send: (name: string) => Promise<void>) {
  const form = document.createElement('form')
  form.innerHTML = `<label>Name <input required maxlength="100" value="Ada"></label>
    <button>Greet</button> <output aria-live="polite"></output>`
  const input = form.querySelector('input')!
  const button = form.querySelector('button')!
  const output = form.querySelector('output')!
  form.onsubmit = async event => {
    event.preventDefault()
    button.disabled = true
    output.value = 'Waiting for a response…'
    try { await send(input.value.trim()) }
    catch (error) { output.value = String(error) }
    finally { button.disabled = false }
  }
  return { form, output }
}
