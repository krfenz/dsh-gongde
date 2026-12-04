# Cyber Wooden Fish

A plugin that exists purely for fun: a wooden fish in the composer dock of
DeepSeek Harness. Click it, hear a `tok`, collect one unit of merit. Merit is
stored on local disk — no account, no cloud, no reset.

## What it shows

- **Dock chip** — `🪘 merit 43` in `conversation.composer.dock`. Click to knock
  once; the caret (`▾`) opens the ledger panel.
- **Ledger panel** — today's knocks, the streak, the current rank and the next
  gate, one canonical scripture, and the last seven days. The panel opens inside
  the dock's own flex flow (above the chip), so it never covers the composer and
  uses no portal, no `position: fixed`, no `document.body`.
- **Knock feedback** — a `功德 +1 / merit +1` label floats above the chip and a
  160 ms WebAudio "tok" plays (synthesised; no audio assets). The speaker button
  in the panel header mutes it; the choice is remembered in `localStorage`.

## How to earn merit

| Way | Example |
| --- | --- |
| Click the chip | +1 |
| Panel buttons | `Knock` +1, `Knock ×10` +10 |
| Slash command | `/gongde`, `/gongde 10`, `/gongde status` |
| Ask the agent | "knock the wooden fish three times" → `gongde_knock` |

Ranks: 🫠 Mortal → 🧘 Novice (9) → 📿 Lay devotee (99) → 🙏 Monk (499) →
🧿 Arhat (999) → 🪷 Bodhisattva (4999) → ☸️ Buddha (9999).

A "day" is a local calendar day with at least one knock; skipping a day resets
the streak to 1. History keeps 60 days; older knocks still count towards the
total.

## Ledger location

`<DSH home>/gongde/<profile>/ledger.json`, written atomically:

```json
{ "version": 1, "total": 43, "day": "2026-12-04", "today": 12, "streak": 3,
  "days": { "2026-12-04": 12, "2026-12-03": 8 } }
```

Deleting the file resets the merit (and the rank). Uninstalling the plugin
leaves the ledger in place, so a reinstall restores it.

## Install

```sh
plugin_manager install_bundle target=<absolute path to this folder>
```

Refresh the page afterwards; the chip appears above the composer.

## Tests

```sh
node --test "tests/*.test.js"
```

26 tests: rank ladder, streak arithmetic, clamping, corrupted-ledger recovery,
tool/command registration, the property-map shape of `parameters`, disabled
mode, and a missing tools service.

## License

MIT.
