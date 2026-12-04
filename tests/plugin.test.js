import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { apply, ledgerPathFor } from '../index.js'

/** A minimal ctx that mirrors the seams `apply` uses. */
function fakeContext({ services = {}, config } = {}) {
  const effects = []
  const provided = new Map()
  const scope = {
    config,
    get: (name) => services[name],
    provide: (name, value) => provided.set(name, value),
    effect(factory, label) {
      const dispose = factory()
      const entry = { label, disposed: false, dispose }
      effects.push(entry)
      return () => {
        entry.disposed = true
        if (typeof dispose === 'function') dispose()
      }
    },
    inject(deps, callback) {
      if (deps.every((dep) => services[dep] !== undefined)) {
        return callback({ ...scope, ...Object.fromEntries(deps.map((dep) => [dep, services[dep]])) })
      }
      return undefined
    },
  }
  return { ctx: scope, effects, provided }
}

function registry() {
  const registered = []
  return {
    registered,
    register(definition) {
      registered.push(definition)
      return () => {
        definition.disposed = true
      }
    },
  }
}

async function withHome(run) {
  const home = await mkdtemp(join(tmpdir(), 'dsh-gongde-'))
  const env = { DSH_HOME: process.env.DSH_HOME, DSH_PROFILE: process.env.DSH_PROFILE }
  process.env.DSH_HOME = home
  process.env.DSH_PROFILE = 'test-profile'
  const cleanup = async () => {
    if (env.DSH_HOME === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = env.DSH_HOME
    if (env.DSH_PROFILE === undefined) delete process.env.DSH_PROFILE
    else process.env.DSH_PROFILE = env.DSH_PROFILE
    await rm(home, { recursive: true, force: true })
  }
  try {
    const result = await run(home)
    await cleanup()
    return result
  } catch (error) {
    await cleanup()
    throw error
  }
}

test('the tool and the command land in the registries', async () => {
  await withHome(async () => {
    const tools = registry()
    const commands = registry()
    const { ctx, effects, provided } = fakeContext({ services: { tools, commands } })
    apply(ctx)

    assert.equal(tools.registered.length, 1)
    assert.equal(tools.registered[0].name, 'gongde_knock')
    assert.equal(commands.registered.length, 1)
    assert.equal(commands.registered[0].name, 'gongde')
    assert.ok(effects.length >= 2)
    assert.equal(provided.get('gongde').rank(9).zh, '沙弥')
  })
})

test('the tool declares parameters as a property map', async () => {
  await withHome(async () => {
    const tools = registry()
    const { ctx } = fakeContext({ services: { tools, commands: registry() } })
    apply(ctx)
    const parameters = tools.registered[0].parameters
    assert.equal(parameters.type, undefined)
    assert.equal(parameters.properties, undefined)
    assert.deepEqual(Object.keys(parameters), ['count'])
    assert.equal(parameters.count.type, 'integer')
    assert.equal(parameters.count.required, undefined)
  })
})

test('knocking persists the ledger and reports the merit', async () => {
  await withHome(async (home) => {
    const tools = registry()
    const { ctx } = fakeContext({ services: { tools, commands: registry() } })
    apply(ctx)

    const result = await tools.registered[0].execute({ count: 3 })
    assert.match(result.text, /功德 \+3/)
    assert.match(result.text, /累计 3/)

    const path = ledgerPathFor(home, 'test-profile')
    const ledger = JSON.parse(await readFile(path, 'utf8'))
    assert.equal(ledger.total, 3)
    assert.equal(ledger.today, 3)
    assert.equal(ledger.streak, 1)
  })
})

test('the command knocks, reads status and rejects unknown moves', async () => {
  await withHome(async () => {
    const commands = registry()
    const { ctx } = fakeContext({ services: { tools: registry(), commands } })
    apply(ctx)
    const { handler } = commands.registered[0]

    const status = await handler({ rawInput: 'status' })
    assert.equal(status.kind, 'success')
    assert.match(status.text, /赛博木鱼账本/)

    const knocks = await handler({ rawInput: '10' })
    assert.equal(knocks.kind, 'success')
    assert.match(knocks.text, /功德 \+10/)

    const more = await handler({ rawInput: 'knock 2' })
    assert.match(more.text, /累计 12/)

    const unknown = await handler({ rawInput: '念经' })
    assert.equal(unknown.kind, 'error')
    assert.match(unknown.text, /不认识的玩法/)
  })
})

test('disabling the plugin leaves the fish asleep', async () => {
  await withHome(async () => {
    const tools = registry()
    const commands = registry()
    const { ctx } = fakeContext({ services: { tools, commands }, config: { enabled: false } })
    apply(ctx)

    const result = await tools.registered[0].execute({ count: 1 })
    assert.match(result.text, /休息/)
    const command = await commands.registered[0].handler({ rawInput: '' })
    assert.equal(command.kind, 'error')
  })
})

test('a missing tools service keeps apply from throwing', async () => {
  await withHome(async () => {
    const { ctx } = fakeContext({ services: {} })
    assert.doesNotThrow(() => apply(ctx))
  })
})
