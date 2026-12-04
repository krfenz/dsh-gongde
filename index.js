/**
 * dsh-gongde — a cyber wooden fish (赛博木鱼) for DeepSeek Harness.
 *
 * Host half: a merit ledger on disk, one tool the model can knock with, and
 * one slash command the dock panel uses. Nothing here touches the file system
 * outside `<DSH home>/gongde/<profile>/`.
 */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  clampKnocks,
  emptyLedger,
  knockLedger,
  normalizeLedger,
  rankFor,
  reportLedger,
  todayKey,
} from './lib/ledger.js'

export const name = 'dsh-gongde'

function textOutput(describeValue) {
  return {
    schema: {
      type: 'object',
      additionalProperties: false,
      properties: { text: { type: 'string' } },
      required: ['text'],
    },
    render: (_args, value) => [{ type: 'text', text: describeValue(value) }],
  }
}

function resolveHome(ctx) {
  const context = typeof ctx?.get === 'function' ? ctx.get('profileContext') : undefined
  const home = typeof context?.home === 'string' && context.home.length > 0
    ? context.home
    : typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.length > 0
      ? process.env.DSH_HOME
      : join(process.env.USERPROFILE || homedir(), '.dsh')
  return home
}

function resolveProfileName(ctx) {
  const context = typeof ctx?.get === 'function' ? ctx.get('profileContext') : undefined
  if (typeof context?.name === 'string' && context.name.length > 0) return context.name
  if (typeof process.env.DSH_PROFILE === 'string' && process.env.DSH_PROFILE.length > 0) return process.env.DSH_PROFILE
  return 'default'
}

function readConfig(ctx) {
  const raw = (() => {
    try {
      return ctx?.config
    } catch {
      return undefined
    }
  })()
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return raw
}

/** A tiny serialized JSON store; the ledger is the only state this plugin owns. */
function createStore(file) {
  let cache = null
  let chain = Promise.resolve()

  async function read() {
    if (cache !== null) return cache
    try {
      cache = normalizeLedger(JSON.parse(await readFile(file, 'utf8')))
    } catch {
      cache = emptyLedger()
    }
    return cache
  }

  async function persist(ledger) {
    await mkdir(dirname(file), { recursive: true })
    const temporary = `${file}.${process.pid}.tmp`
    await writeFile(temporary, `${JSON.stringify(ledger, null, 2)}\n`, 'utf8')
    await rename(temporary, file)
  }

  return {
    async status() {
      await chain
      return read()
    },
    knock(amount) {
      const task = chain.then(async () => {
        const ledger = knockLedger(await read(), amount, todayKey())
        await persist(ledger)
        cache = ledger
        return ledger
      })
      chain = task.then(
        () => undefined,
        () => undefined,
      )
      return task
    },
  }
}

function formatHistory(ledger) {
  const days = Object.keys(ledger.days).sort().slice(-7)
  if (days.length === 0) return '   最近还没有敲击记录。'
  const parts = days.map((day) => `${day.slice(5)} ${ledger.days[day]} 下`)
  return `   最近：${parts.join(' · ')}`
}

function reportStatus(ledger) {
  const rank = rankFor(ledger.total)
  const next = rank.next === null ? '（已是最高境界，随喜）' : `（再敲 ${rank.remaining} 下晋 ${rank.next.zh}）`
  return [
    '🪘 赛博木鱼账本',
    `   累计功德 ${ledger.total} · 今日 ${ledger.today} 下 · 连修 ${ledger.streak} 天`,
    `   境界：${rank.emoji} ${rank.zh} ${next}`,
    formatHistory(ledger),
  ].join('\n')
}

function createKnockTool(store, config) {
  return {
    name: 'gongde_knock',
    description:
      '敲赛博木鱼，功德 +1（可一次多敲）。当用户说「敲木鱼」「攒功德」「今天好累」「求个吉利」时调用；也可以主动替用户敲一下再汇报境界。账本按天累计，不会清空。',
    parameters: {
      count: {
        type: 'integer',
        description: '敲几下，1–99，默认 1。',
      },
    },
    output: textOutput((value) => String(value?.text ?? '')),
    presentCall: () => ({ card: 'generic', title: '🪘 赛博木鱼', kind: 'other' }),
    async execute(args) {
      if (config.enabled === false) {
        return { text: '🪘 木鱼今天休息（dsh-gongde 已停用）。' }
      }
      const amount = clampKnocks(args?.count ?? 1)
      const ledger = await store.knock(amount)
      return { text: reportLedger(ledger, amount) }
    },
  }
}

function createCommand(store, config) {
  return {
    definitionId: 'dsh-gongde:command',
    name: 'gongde',
    description: '赛博木鱼：/gongde 敲一下，/gongde 10 敲十下，/gongde status 查看功德账本。',
    handler: async (invocation) => {
      if (config.enabled === false) {
        return { kind: 'error', text: '🪘 木鱼今天休息（dsh-gongde 已停用）。' }
      }
      const raw = typeof invocation?.rawInput === 'string' ? invocation.rawInput.trim() : ''
      const words = raw.split(/\s+/).filter(Boolean)
      const head = (words[0] ?? '').toLowerCase()

      if (head === '' || head === 'status' || head === 'stats') {
        return { kind: 'success', text: reportStatus(await store.status()) }
      }
      if (head === 'knock') {
        const ledger = await store.knock(clampKnocks(words[1] ?? 1))
        return { kind: 'success', text: reportLedger(ledger, clampKnocks(words[1] ?? 1)) }
      }
      if (/^\d+$/.test(head)) {
        const amount = clampKnocks(head)
        const ledger = await store.knock(amount)
        return { kind: 'success', text: reportLedger(ledger, amount) }
      }
      return {
        kind: 'error',
        text: `不认识的玩法：${raw}。试试 /gongde、/gongde 10 或 /gongde status。`,
      }
    },
  }
}

export function apply(ctx) {
  const config = { enabled: true, ...readConfig(ctx) }
  const home = resolveHome(ctx)
  const profileName = resolveProfileName(ctx)
  const store = createStore(join(home, 'gongde', profileName, 'ledger.json'))

  ctx.inject(['tools'], (scope) => {
    scope.effect(() => scope.tools.register(createKnockTool(store, config)), 'dsh-gongde: tool')
  })

  ctx.inject(['commands'], (scope) => {
    scope.effect(() => scope.commands.register(createCommand(store, config)), 'dsh-gongde: command')
  })

  try {
    ctx.provide('gongde', {
      knock: (amount) => store.knock(amount),
      status: () => store.status(),
      rank: (total) => rankFor(total),
    })
  } catch {
    // The service seam is optional; the tool and the command still work.
  }
}

/** Exported for the tests: the ledger location for a given home/profile. */
export function ledgerPathFor(home, profileName) {
  return join(home, 'gongde', profileName, 'ledger.json')
}
