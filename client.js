/**
 * dsh-gongde — client half.
 *
 * A wooden fish in the composer dock: click it to knock, open the ledger to
 * see today's merit, your rank and a canonical scripture. Sound is a short
 * WebAudio "tok" — no audio assets, no network, no `document.*` side effects.
 */

window.__ModuleLoader__.load({
  id: 'dsh-gongde',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const EN = {
      chip: '功德',
      open: 'Ledger',
      close: 'Close',
      title: '赛博木鱼 (Cyber Wooden Fish)',
      knock: 'Knock',
      knockTen: 'Knock ×10',
      mute: 'Mute',
      unmute: 'Sound',
      loading: 'Knocking…',
      empty: 'The fish has not sounded yet. Give it a knock.',
      error: 'The fish is stuck',
      hint: 'Click the fish to knock; ▾ opens the ledger.',
      lastKnock: '+1 merit',
    }

    const ZH = {
      chip: '功德',
      open: '账本',
      close: '关闭',
      title: '赛博木鱼',
      knock: '敲一下',
      knockTen: '连敲 ×10',
      mute: '静音',
      unmute: '开声',
      loading: '正在敲钟…',
      empty: '木鱼还没响过。点一下试试。',
      error: '木鱼卡住了',
      hint: '点木鱼敲一下；▾ 打开账本。',
      lastKnock: '刚刚 +1 功德',
    }

    const DICTIONARIES = { en: EN, zh: ZH }

    /** Used when the renderer does not hand over a `t` prop. */
    const FALLBACK = (() => {
      try {
        const language = String(window?.navigator?.language ?? '')
        return /^zh/i.test(language) ? ZH : EN
      } catch {
        return EN
      }
    })()

    /** `t` is optional: the dock still renders if the locale service is absent. */
    function say(t, key) {
      if (typeof t !== 'function') return FALLBACK[key]
      try {
        const value = t(key)
        if (typeof value === 'string' && value.length > 0 && value !== key) return value
      } catch {
        // a locale that throws must not break the joke
      }
      return FALLBACK[key]
    }

    /** Reduce the command envelope into displayable text plus a tone. */
    function readOutcome(outcome, t) {
      if (outcome === undefined || outcome === null) {
        return { text: say(t, 'error'), tone: 'error' }
      }
      if (outcome.ok === false) {
        const message = typeof outcome.error?.message === 'string' ? outcome.error.message : JSON.stringify(outcome.error)
        return { text: `${say(t, 'error')} · ${message}`, tone: 'error' }
      }
      const value = outcome.value?.result ?? outcome.value
      if (value === null || typeof value !== 'object') {
        return { text: say(t, 'error'), tone: 'error' }
      }
      const text = typeof value.text === 'string' && value.text.length > 0 ? value.text : ''
      if (value.kind === 'error') return { text: text || say(t, 'error'), tone: 'error' }
      return { text, tone: 'ok' }
    }

    const STYLE = `
      .gongde { display:flex; flex-direction:column; align-items:flex-start; gap:6px; position:relative }
      .gongde-row { display:flex; align-items:center; gap:4px }
      .gongde-chip, .gongde-caret {
        display:inline-flex; align-items:center; gap:4px;
        height:24px; padding:0 9px; border-radius:999px; cursor:pointer;
        border:1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.28));
        background:var(--dsw-alias-button-floating-fill, rgba(128,128,128,.10));
        color:var(--dsw-alias-label-primary, #1f2328);
        font:500 11px/1 ui-sans-serif, system-ui, "Segoe UI", sans-serif;
        letter-spacing:.02em;
      }
      .gongde-caret { padding:0 6px; color:var(--dsw-alias-label-tertiary, #6b7280) }
      .gongde-chip:hover, .gongde-caret:hover {
        background:var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.18));
      }
      .gongde-chip:active { transform:scale(.94) }
      .gongde-chip .count { font-variant-numeric:tabular-nums; opacity:.85 }
      .gongde-panel {
        width:min(320px, 66vw); max-height:min(40vh, 300px); overflow:auto;
        padding:10px 12px; border-radius:12px;
        border:1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.28));
        background:var(--dsw-alias-card-fill, #fff);
        color:var(--dsw-alias-label-primary, #1f2328);
        box-shadow:0 8px 24px rgba(0,0,0,.10);
      }
      .gongde-head { display:flex; align-items:center; gap:8px; margin-bottom:6px }
      .gongde-title { font:600 12px/1.3 ui-sans-serif, system-ui, sans-serif }
      .gongde-icon {
        margin-left:auto; border:0; background:transparent; cursor:pointer;
        color:var(--dsw-alias-label-tertiary, #6b7280); font:500 13px/1 sans-serif; padding:2px 4px;
      }
      .gongde-body {
        white-space:pre-wrap; overflow-wrap:anywhere;
        font:11px/1.55 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        color:var(--dsw-alias-label-primary, #1f2328);
      }
      .gongde-body[data-tone="error"] { color:var(--dsw-alias-state-error-primary, #b42318) }
      .gongde-actions { display:flex; flex-wrap:wrap; gap:6px; margin-top:8px }
      .gongde-action {
        height:24px; padding:0 9px; border-radius:8px; cursor:pointer;
        border:1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.28));
        background:var(--dsw-alias-button-floating-fill, rgba(128,128,128,.10));
        color:var(--dsw-alias-label-primary, #1f2328);
        font:500 11px/1 ui-sans-serif, system-ui, sans-serif;
      }
      .gongde-action:hover { background:var(--dsw-alias-card-fill-hover, rgba(128,128,128,.16)) }
      .gongde-action[data-tone="hot"] {
        border-color:var(--dsw-alias-state-business-primary, #2563eb);
        color:var(--dsw-alias-state-business-primary, #2563eb);
      }
      .gongde-hint { margin-top:6px; font:10.5px/1.4 ui-sans-serif, system-ui, sans-serif; color:var(--dsw-alias-label-tertiary, #6b7280) }
      .gongde-toast {
        position:absolute; left:8px; bottom:26px; pointer-events:none;
        font:600 11px/1 ui-sans-serif, system-ui, sans-serif;
        color:var(--dsw-alias-state-success-primary, #157347);
      }
      @media (prefers-reduced-motion: no-preference) {
        .gongde-toast { animation:gongde-rise .9s ease-out forwards }
      }
      @keyframes gongde-rise {
        0%   { opacity:0; transform:translateY(0) scale(.9) }
        25%  { opacity:1; transform:translateY(-6px) scale(1) }
        100% { opacity:0; transform:translateY(-26px) scale(1.05) }
      }
    `

    let audioContext = null

    function ensureAudio() {
      if (typeof window === 'undefined') return null
      if (audioContext !== null) return audioContext
      const Ctor = window.AudioContext || window.webkitAudioContext
      if (typeof Ctor !== 'function') return null
      try {
        audioContext = new Ctor()
      } catch {
        audioContext = null
      }
      return audioContext
    }

    /** The tok of a wooden fish: one damped sine pluck, ~150 ms, no assets. */
    function playTok() {
      const context = ensureAudio()
      if (context === null) return
      if (context.state === 'suspended') context.resume().catch(() => {})
      const now = context.currentTime
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(240, now)
      oscillator.frequency.exponentialRampToValueAtTime(110, now + 0.09)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.006)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(now)
      oscillator.stop(now + 0.18)
    }

    function readMuted() {
      try {
        return window.localStorage.getItem('dsh-gongde:muted') === '1'
      } catch {
        return false
      }
    }

    function writeMuted(muted) {
      try {
        window.localStorage.setItem('dsh-gongde:muted', muted ? '1' : '0')
      } catch {
        // private mode / storage disabled: the toggle still works for this page
      }
    }

    function parseTotal(text) {
      const match = /累计(?:功德)?\s*([\d,]+)/.exec(text ?? '')
      if (match === null) return null
      const value = Number(match[1].replaceAll(',', ''))
      return Number.isFinite(value) ? value : null
    }

    function makeControl(runCommand) {
      return function GongdeDock(props) {
        const sessionId = props?.sessionId
        const t = props?.t
        const [open, setOpen] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [text, setText] = React.useState('')
        const [tone, setTone] = React.useState('ok')
        const [total, setTotal] = React.useState(null)
        const [muted, setMuted] = React.useState(readMuted)
        const [toast, setToast] = React.useState(null)
        const alive = React.useRef(true)
        const toastTimer = React.useRef(null)
        const mounted = React.useRef(false)

        React.useEffect(() => {
          alive.current = true
          return () => {
            alive.current = false
            if (toastTimer.current !== null) clearTimeout(toastTimer.current)
          }
        }, [])

        const run = React.useCallback(
          async (line) => {
            try {
              const outcome = await runCommand(sessionId, line)
              if (!alive.current) return { text: '', tone: 'ok' }
              return readOutcome(outcome, t)
            } catch (error) {
              return { text: `${say(t, 'error')} · ${error?.message ?? String(error)}`, tone: 'error' }
            }
          },
          [runCommand, sessionId, t],
        )

        React.useEffect(() => {
          if (mounted.current) return
          mounted.current = true
          let cancelled = false
          ;(async () => {
            const result = await run('/gongde status')
            if (cancelled || !alive.current) return
            setText(result.text)
            setTone(result.tone)
            const parsed = parseTotal(result.text)
            if (parsed !== null) setTotal(parsed)
          })()
          return () => {
            cancelled = true
          }
        }, [run])

        const flash = (amount) => {
          setToast({ id: Date.now(), amount })
          if (toastTimer.current !== null) clearTimeout(toastTimer.current)
          toastTimer.current = setTimeout(() => {
            if (alive.current) setToast(null)
          }, 900)
        }

        const knock = async (amount) => {
          if (busy) return
          setBusy(true)
          if (muted !== true) playTok()
          flash(amount)
          setTotal((current) => (current === null ? current : current + amount))
          const result = await run(amount > 1 ? `/gongde ${amount}` : '/gongde')
          if (alive.current) {
            setText(result.text)
            setTone(result.tone)
            const parsed = parseTotal(result.text)
            if (parsed !== null) {
              setTotal((current) => (current === null || parsed > current ? parsed : current))
            }
            setBusy(false)
          }
        }

        const toggleMuted = () => {
          setMuted((current) => {
            const next = current !== true
            writeMuted(next)
            return next
          })
        }

        const chipLabel = total === null ? say(t, 'chip') : `${say(t, 'chip')} ${total}`

        return h(
          'div',
          { className: 'gongde' },
          h('style', { key: 'style' }, STYLE),
          open === true
            ? h(
                'section',
                { key: 'panel', className: 'gongde-panel', role: 'region', 'aria-label': say(t, 'title') },
                h(
                  'div',
                  { key: 'head', className: 'gongde-head' },
                  h('span', { key: 'title', className: 'gongde-title' }, `🪘 ${say(t, 'title')}`),
                  h(
                    'button',
                    {
                      key: 'mute',
                      type: 'button',
                      className: 'gongde-icon',
                      onClick: toggleMuted,
                      title: muted === true ? say(t, 'unmute') : say(t, 'mute'),
                    },
                    muted === true ? '🔇' : '🔊',
                  ),
                  h(
                    'button',
                    {
                      key: 'close',
                      type: 'button',
                      className: 'gongde-icon',
                      onClick: () => setOpen(false),
                      title: say(t, 'close'),
                    },
                    '×',
                  ),
                ),
                h(
                  'div',
                  { key: 'body', className: 'gongde-body', 'data-tone': tone, role: 'status' },
                  text.length > 0 ? text : busy === true ? say(t, 'loading') : say(t, 'empty'),
                ),
                h(
                  'div',
                  { key: 'actions', className: 'gongde-actions' },
                  h(
                    'button',
                    {
                      key: 'knock',
                      type: 'button',
                      className: 'gongde-action',
                      'data-tone': 'hot',
                      disabled: busy === true,
                      onClick: () => void knock(1),
                    },
                    `🪘 ${say(t, 'knock')}`,
                  ),
                  h(
                    'button',
                    {
                      key: 'ten',
                      type: 'button',
                      className: 'gongde-action',
                      disabled: busy === true,
                      onClick: () => void knock(10),
                    },
                    say(t, 'knockTen'),
                  ),
                ),
                h('p', { key: 'hint', className: 'gongde-hint' }, say(t, 'hint')),
              )
            : null,
          h(
            'div',
            { key: 'row', className: 'gongde-row' },
            h(
              'button',
              {
                key: 'chip',
                type: 'button',
                className: 'gongde-chip',
                'aria-label': say(t, 'knock'),
                title: say(t, 'knock'),
                onMouseDown: (event) => event.preventDefault(),
                onClick: () => void knock(1),
              },
              h('span', { key: 'emoji' }, '🪘'),
              h('span', { key: 'label', className: 'count' }, chipLabel),
            ),
            h(
              'button',
              {
                key: 'caret',
                type: 'button',
                className: 'gongde-caret',
                'aria-expanded': open === true,
                'aria-label': say(t, 'open'),
                title: say(t, 'open'),
                onMouseDown: (event) => event.preventDefault(),
                onClick: () => setOpen((current) => current !== true),
              },
              open === true ? '▴' : '▾',
            ),
          ),
          toast === null
            ? null
            : h('span', { key: `toast-${toast.id}`, className: 'gongde-toast' }, `功德 +${toast.amount}`),
        )
      }
    }

    function apply(ctx) {
      const runCommand = async (sessionId, line) => {
        const commands = ctx?.remote?.commands
        if (typeof commands?.execute !== 'function') {
          return { ok: false, error: { message: 'the session command service is unavailable' } }
        }
        return commands.execute(sessionId, line, [])
      }
      const Entry = makeControl(runCommand)

      const installDictionaries = () => {
        const locale = typeof ctx.get === 'function' ? ctx.get('locale') : undefined
        if (typeof locale?.register !== 'function') return
        ctx.effect(() => locale.register('gongde', DICTIONARIES), 'dsh-gongde: dictionaries')
      }

      if (typeof ctx.get === 'function' && ctx.get('locale') !== undefined) {
        installDictionaries()
      } else {
        ctx.inject(['locale'], () => installDictionaries())
      }

      ctx.slots.inject('conversation.composer.dock', () =>
        ctx.slots.register(
          {
            name: 'conversation.composer.dock',
            id: 'gongde.fish',
            order: 901,
            locale: 'gongde',
            inject: () => ({}),
          },
          Entry,
        ),
      )
    }

    return {
      inject: ['slots', 'remote', 'remote.commands'],
      apply,
      __test: { say, readOutcome, parseTotal, DICTIONARIES, FALLBACK, STYLE, makeControl },
    }
  },
})
