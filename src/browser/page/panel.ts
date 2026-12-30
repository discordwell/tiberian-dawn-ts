// The page's own dialogs. They are plain HTML, and nothing in them looks like the game.

type Content = Node | string

/** An element with attributes and content. */
export function Make<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...content: Content[]): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), props)
  element.append(...content)
  return element
}

/** A setting with its name in front. */
export const Labelled = (name: string, control: Node, value: Content = ''): HTMLElement => Make('label', { className: 'setting' }, Make('span', {}, name), control, value)

export interface AnswerType<T extends string> {
  readonly Value: T
  readonly Label: string
  /** The Escape key stands for this one. */
  readonly IsEscape?: boolean
}

/** Asks the player something, and gives the value of the button that was pressed. */
export function Ask<T extends string>(title: string, content: Content[], answers: readonly AnswerType<T>[]): Promise<T> {
  return new Promise((resolve) => {
    const buttons = answers.map(({ Value, Label }) => Make('button', { value: Value }, Label))
    const form = Make('form', { method: 'dialog' }, Make('h2', {}, title), ...content, Make('div', { className: 'buttons' }, ...buttons))
    const dialog = Make('dialog', {}, form)
    dialog.addEventListener('close', () => {
      if (dialog.open) return // It was shown again.
      const value = dialog.returnValue || answers.find((answer) => answer.IsEscape)?.Value
      if (value === undefined) return dialog.showModal()
      dialog.remove()
      resolve(value as T)
    })
    document.body.append(dialog)
    dialog.showModal()
    // The first field would get the focus, and on a phone the keyboard with it.
    buttons[0]!.focus()
  })
}

/** In Safari a page that goes to the full screen covers the dialog that is open. */
document.addEventListener('fullscreenchange', () => {
  const dialog = document.querySelector('dialog')
  const focused = document.activeElement
  if (!dialog?.open) return
  dialog.close()
  dialog.showModal()
  if (focused instanceof HTMLElement) focused.focus()
})

export const Tell = (title: string, content: Content[], label = 'OK'): Promise<string> => Ask(title, content, [{ Value: 'ok', Label: label, IsEscape: true }])

export function Choice(options: readonly (readonly [value: string, name: string])[], selected?: string): HTMLSelectElement {
  return Make('select', {}, ...options.map(([value, name]) => Make('option', { value, selected: value === selected }, name)))
}

/** A slider that calls `changed` at each step. */
export function Slider(value: number, max: number, changed: (value: number) => void = () => {}, min = 0, step = 1): HTMLInputElement {
  // The limits come before the value, or the browser cuts it to its own.
  const slider = Make('input', { type: 'range' })
  Object.assign(slider, { min: String(min), max: String(max), step: String(step) })
  slider.value = String(value)
  slider.addEventListener('input', () => changed(slider.valueAsNumber))
  return slider
}
