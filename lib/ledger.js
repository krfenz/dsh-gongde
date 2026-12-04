/**
 * The ledger of one Buddhist practitioner (i.e. whoever owns this DSH profile).
 *
 * Pure functions only: everything here is deterministic so the joke survives
 * testing. The clock is always injected as a `YYYY-MM-DD` string in local time.
 */

export const RANKS = [
  { at: 0, zh: '凡人', en: 'Mortal', emoji: '🫠' },
  { at: 9, zh: '沙弥', en: 'Novice', emoji: '🧘' },
  { at: 99, zh: '居士', en: 'Lay devotee', emoji: '📿' },
  { at: 499, zh: '比丘', en: 'Monk', emoji: '🙏' },
  { at: 999, zh: '罗汉', en: 'Arhat', emoji: '🧿' },
  { at: 4999, zh: '菩萨', en: 'Bodhisattva', emoji: '🪷' },
  { at: 9999, zh: '佛', en: 'Buddha', emoji: '☸️' },
]

/** Very serious canonical scripture. Do not edit lightly. */
export const SUTRAS = [
  '代码即空，空即代码。',
  'Bug 非 Bug，执着即是 Bug。',
  '不是不报，是 CI 还没跑。',
  '一切有为法，如梦幻泡影，如露亦如电，应作如是观。',
  '改一个 Bug，度一个众生。',
  '需求无自性，产品经理亦复如是。',
  '不该动的分支，不要动。',
  'merge 冲突处，正是修行时。',
  '万法皆空，因果不空，回滚不空。',
  '键盘一响，黄金万两。',
  '你不响，他不响，linter 响。',
  '放下 deadline，立地成佛。',
  '精进如逆水行舟，不加班则退。',
  '色即是空，空即是一个 `undefined`。',
  '众生皆苦，苦在 `any`。',
  '一敲一放下，再敲还想敲。',
  '南无阿弥陀佛，南无 stack trace。',
  '此心安处，是 main 分支。',
]

/** Today, as the local calendar day. */
export function todayKey(now = new Date()) {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function emptyLedger() {
  return { version: 1, total: 0, day: '', today: 0, streak: 0, days: {} }
}

/** Parse a stored blob defensively; a corrupted file must not break the joke. */
export function normalizeLedger(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const days = {}
  if (source.days && typeof source.days === 'object') {
    for (const [day, count] of Object.entries(source.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Number(count)) && Number(count) > 0) {
        days[day] = Math.floor(Number(count))
      }
    }
  }
  const total = Math.max(0, Math.floor(Number(source.total) || 0))
  const today = Math.max(0, Math.floor(Number(source.today) || 0))
  const streak = Math.max(0, Math.floor(Number(source.streak) || 0))
  const day = typeof source.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(source.day) ? source.day : ''
  return { version: 1, total, day, today, streak, days: pruneDays(days) }
}

/** Keep the last two months of history; nobody needs last year's merit. */
function pruneDays(days, keep = 60) {
  const keys = Object.keys(days).sort()
  if (keys.length <= keep) return days
  const pruned = {}
  for (const key of keys.slice(-keep)) pruned[key] = days[key]
  return pruned
}

function previousDay(day) {
  const [year, month, date] = day.split('-').map(Number)
  const stamp = new Date(Date.UTC(year, month - 1, date))
  stamp.setUTCDate(stamp.getUTCDate() - 1)
  return stamp.toISOString().slice(0, 10)
}

/**
 * Knock the wooden fish `count` times on `day`.
 *
 * Returns a NEW ledger; `streak` counts consecutive days with at least one
 * knock (a missed day resets it to 1 for the new day).
 */
export function knockLedger(ledger, count, day) {
  const amount = clampKnocks(count)
  const current = normalizeLedger(ledger)
  const next = { ...current, days: { ...current.days } }

  if (current.day !== day) {
    next.day = day
    next.today = 0
    next.streak = current.day && previousDay(day) === current.day ? current.streak + 1 : 1
  }

  next.today += amount
  next.total += amount
  next.days[day] = (next.days[day] ?? 0) + amount
  return { ...next, days: pruneDays(next.days) }
}

export function clampKnocks(value, max = 99) {
  const count = Math.floor(Number(value))
  if (!Number.isFinite(count) || count < 1) return 1
  return Math.min(count, max)
}

/** The rank reached at `total` knocks, plus the next gate. */
export function rankFor(total) {
  const value = Math.max(0, Math.floor(Number(total) || 0))
  let index = 0
  for (let i = 0; i < RANKS.length; i += 1) {
    if (value >= RANKS[i].at) index = i
  }
  const rank = RANKS[index]
  const next = RANKS[index + 1] ?? null
  return {
    index,
    level: index + 1,
    at: rank.at,
    zh: rank.zh,
    en: rank.en,
    emoji: rank.emoji,
    next,
    remaining: next === null ? 0 : next.at - value,
  }
}

/** The message the command and the tool both return. */
export function reportLedger(ledger, gained = 0) {
  const current = normalizeLedger(ledger)
  const rank = rankFor(current.total)
  const next = rank.next === null ? '（已是最高境界，随喜）' : `（再敲 ${rank.remaining} 下晋 ${rank.next.zh}）`
  const lines = [
    current.total === 0 ? '🪘 木鱼还没响过，施主不敲一下吗。' : `🪘 咚——功德 +${clampKnocks(gained, 99999)}（累计 ${current.total}）`,
    `   今日 ${current.today} 下 · 连修 ${current.streak} 天`,
    `   境界：${rank.emoji} ${rank.zh}${next}`,
    `   偈语：「${SUTRAS[current.total % SUTRAS.length]}」`,
  ]
  return lines.join('\n')
}
