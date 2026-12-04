import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')

function loadBundle({ language = 'zh-CN' } = {}) {
  let captured = null
  const window = {
    __ModuleLoader__: { load: (entry) => { captured = entry } },
    navigator: { language },
    AudioContext: undefined,
    localStorage: {
      store: new Map(),
      getItem(key) { return this.store.has(key) ? this.store.get(key) : null },
      setItem(key, value) { this.store.set(key, String(value)) },
    },
  }
  const react = {
    createElement: () => null,
    useState: (initial) => [initial, () => {}],
    useEffect: () => {},
    useCallback: (fn) => fn,
    useRef: (initial) => ({ current: initial }),
  }
  const require = (name) => {
    if (name === 'react') return react
    throw new Error(`unexpected module: ${name}`)
  }
  // eslint-disable-next-line no-new-func
  new Function('window', 'document', source)(window, { head: {}, body: {} })
  assert.ok(captured !== null, 'the bundle must call window.__ModuleLoader__.load')
  return { id: captured.id, module: captured.factory(require), window }
}

test('the bundle registers a lazily loaded factory under its package name', () => {
  const { id, module } = loadBundle()
  assert.equal(id, 'dsh-gongde')
  assert.deepEqual(module.inject, ['slots', 'remote', 'remote.commands'])
  assert.equal(typeof module.apply, 'function')
})

test('apply registers one dock entry with a locale namespace', () => {
  const { module } = loadBundle()
  const registrations = []
  const effects = []
  const ctx = {
    get: () => undefined,
    effect: (factory) => { effects.push(factory()) },
    inject: () => {},
    slots: {
      inject: (name, factory) => {
        assert.equal(name, 'conversation.composer.dock')
        registrations.push(factory())
      },
      register: (options, component) => ({ options, component }),
    },
    remote: { commands: { execute: async () => ({ ok: true, value: { kind: 'success', text: '' } }) } },
  }
  module.apply(ctx)
  assert.equal(registrations.length, 1)
  assert.equal(registrations[0].options.id, 'gongde.fish')
  assert.equal(registrations[0].options.order, 901)
  assert.equal(registrations[0].options.locale, 'gongde')
})

test('both dictionaries carry every key', () => {
  const { module } = loadBundle()
  const { DICTIONARIES } = module.__test
  const english = Object.keys(DICTIONARIES.en).sort()
  const chinese = Object.keys(DICTIONARIES.zh).sort()
  assert.deepEqual(english, chinese)
})

test('say falls back when the translator is missing, throwing or echoing the key', () => {
  const { module } = loadBundle()
  const { say, FALLBACK } = module.__test
  assert.equal(say(undefined, 'knock'), FALLBACK.knock)
  assert.equal(say(() => '敲一下', 'knock'), '敲一下')
  assert.equal(say((key) => key, 'knock'), FALLBACK.knock)
  assert.equal(say(() => { throw new Error('boom') }, 'knock'), FALLBACK.knock)
})

test('the fallback follows the browser language', () => {
  assert.equal(loadBundle({ language: 'zh-CN' }).module.__test.FALLBACK.knock, '敲一下')
  assert.equal(loadBundle({ language: 'en-US' }).module.__test.FALLBACK.knock, 'Knock')
})

test('readOutcome reduces the command envelope', () => {
  const { module } = loadBundle()
  const { readOutcome } = module.__test
  assert.equal(readOutcome(undefined).tone, 'error')
  assert.equal(readOutcome({ ok: false, error: { message: 'nope' } }).tone, 'error')
  assert.match(readOutcome({ ok: false, error: { message: 'nope' } }).text, /nope/)
  assert.deepEqual(readOutcome({ ok: true, value: { result: { kind: 'success', text: '🪘 ok' } } }), { text: '🪘 ok', tone: 'ok' })
  assert.equal(readOutcome({ ok: true, value: { result: { kind: 'error', text: 'bad' } } }).tone, 'error')
  assert.equal(readOutcome({ ok: true, value: { kind: 'success', text: 'direct' } }).text, 'direct')
})

test('parseTotal reads the accumulated merit', () => {
  const { module } = loadBundle()
  const { parseTotal } = module.__test
  assert.equal(parseTotal('累计 43'), 43)
  assert.equal(parseTotal('累计功德 1,234'), 1234)
  assert.equal(parseTotal('no number here'), null)
})

test('the panel lives in the dock flow: no fixed layer, no portal, no document writes', () => {
  const { module } = loadBundle()
  const style = module.__test.STYLE
  assert.doesNotMatch(style, /position:\s*fixed/)
  assert.doesNotMatch(style, /z-index/)
  assert.match(style, /--dsw-alias-/)
  assert.doesNotMatch(source, /document\.(head|body)/)
  assert.doesNotMatch(source, /createPortal/)
})
