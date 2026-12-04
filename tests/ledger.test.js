import assert from 'node:assert/strict'
import test from 'node:test'
import {
  RANKS,
  SUTRAS,
  clampKnocks,
  emptyLedger,
  knockLedger,
  normalizeLedger,
  rankFor,
  reportLedger,
  todayKey,
} from '../lib/ledger.js'

test('the rank ladder is monotonic and starts at the mortal', () => {
  assert.equal(RANKS[0].at, 0)
  for (let i = 1; i < RANKS.length; i += 1) {
    assert.ok(RANKS[i].at > RANKS[i - 1].at, `${RANKS[i].zh} must sit above ${RANKS[i - 1].zh}`)
  }
})

test('rankFor never exceeds the ladder and reports the next gate', () => {
  assert.equal(rankFor(0).zh, '凡人')
  assert.equal(rankFor(8).remaining, 1)
  assert.equal(rankFor(9).zh, '沙弥')
  assert.equal(rankFor(98).next.zh, '居士')
  assert.equal(rankFor(9999).zh, '佛')
  assert.equal(rankFor(50000).zh, '佛')
  assert.equal(rankFor(50000).next, null)
})

test('the first knock of a day opens a streak of one', () => {
  const ledger = knockLedger(emptyLedger(), 3, '2026-12-04')
  assert.equal(ledger.total, 3)
  assert.equal(ledger.today, 3)
  assert.equal(ledger.streak, 1)
  assert.equal(ledger.day, '2026-12-04')
  assert.equal(ledger.days['2026-12-04'], 3)
})

test('more knocks on the same day accumulate without touching the streak', () => {
  const first = knockLedger(emptyLedger(), 2, '2026-12-04')
  const second = knockLedger(first, 5, '2026-12-04')
  assert.equal(second.total, 7)
  assert.equal(second.today, 7)
  assert.equal(second.streak, 1)
  assert.equal(second.days['2026-12-04'], 7)
})

test('a knock on the next day extends the streak', () => {
  const first = knockLedger(emptyLedger(), 1, '2026-12-03')
  const second = knockLedger(first, 1, '2026-12-04')
  assert.equal(second.streak, 2)
  assert.equal(second.today, 1)
  assert.equal(second.total, 2)
})

test('a missed day resets the streak to one', () => {
  const first = knockLedger(emptyLedger(), 1, '2026-12-01')
  const later = knockLedger(first, 1, '2026-12-04')
  assert.equal(later.streak, 1)
  assert.equal(later.total, 2)
})

test('knocks above the ceiling are clamped, junk becomes one', () => {
  assert.equal(clampKnocks(1000), 99)
  assert.equal(clampKnocks(0), 1)
  assert.equal(clampKnocks(-4), 1)
  assert.equal(clampKnocks('12'), 12)
  assert.equal(clampKnocks('nope'), 1)
  assert.equal(clampKnocks(undefined), 1)
})

test('a corrupted ledger normalizes instead of throwing', () => {
  assert.deepEqual(normalizeLedger(null), emptyLedger())
  assert.deepEqual(normalizeLedger('garbage'), emptyLedger())
  const messy = normalizeLedger({ total: -3, days: { '2026-12-04': 4, bad: 'x', '2026-12-05': 0 } })
  assert.equal(messy.total, 0)
  assert.deepEqual(messy.days, { '2026-12-04': 4 })
})

test('the ledger keeps at most sixty days of history', () => {
  const start = new Date(Date.UTC(2026, 0, 1))
  let ledger = emptyLedger()
  for (let i = 0; i < 90; i += 1) {
    const day = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10)
    ledger = knockLedger(ledger, 1, day)
  }
  assert.ok(Object.keys(ledger.days).length <= 60)
  assert.equal(ledger.total, 90)
})

test('reports carry the merit, streak, rank and a scripture', () => {
  const ledger = knockLedger(emptyLedger(), 12, '2026-12-04')
  const text = reportLedger(ledger, 12)
  assert.match(text, /功德 \+12/)
  assert.match(text, /累计 12/)
  assert.match(text, /今日 12 下/)
  assert.match(text, /连修 1 天/)
  assert.match(text, /沙弥/)
  assert.ok(text.includes(SUTRAS[12 % SUTRAS.length]))
})

test('an empty ledger still has something to say', () => {
  assert.match(reportLedger(emptyLedger(), 0), /木鱼还没响过/)
})

test('todayKey is a local calendar day', () => {
  assert.match(todayKey(new Date(2026, 11, 4, 23, 30)), /^2026-12-04$/)
  assert.match(todayKey(new Date(2026, 0, 9, 0, 1)), /^2026-01-09$/)
})
