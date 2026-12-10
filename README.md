# dsh-gongde · 赛博木鱼

<p align="center"><img src="docs/hero.gif" alt="赛博木鱼：点一下，功德 +1" width="760"></p>

A wooden fish for DeepSeek Harness. It sits in the composer dock, next to the
send button: click it, hear a `tok`, collect merit. Run out of virtue? Knock
more. Bored? Open the ledger and see how many lifetimes of meditation you need
to reach 佛.

The ledger is local, on disk, and never resets itself — no cloud, no account,
no streaks to buy back with real money.

```
🪘 咚——功德 +1（累计 43）
   今日 12 下 · 连修 3 天
   境界：🧘 沙弥（再敲 56 下晋 居士）
   偈语：「Bug 非 Bug，执着即是 Bug。」
```

## What it does

- **Dock chip** — `🪘 功德 43` in `conversation.composer.dock`; one click knocks
  once. `▾` opens the ledger panel (today, streak, rank, scripture, history).
- **Ledger panel** — knock once, knock ten times, mute the sound. Everything
  else is honest data from the host.
- **`/gongde` command** — `/gongde` knocks once, `/gongde 10` knocks ten times,
  `/gongde status` prints the ledger.
- **`gongde_knock` tool** — the agent can knock for you. Ask it to "敲一下木鱼"
  or "给我攒点功德"; the tool returns the same report the panel shows.
- **Sound** — a 160 ms WebAudio "tok", no audio files. Mute is remembered in
  `localStorage`; the `🔊 / 🔇` toggle lives in the panel header.

## Ranks

| 功德 | 境界 |
| --- | --- |
| 0 | 🫠 凡人 |
| 9 | 🧘 沙弥 |
| 99 | 📿 居士 |
| 499 | 🙏 比丘 |
| 999 | 🧿 罗汉 |
| 4999 | 🪷 菩萨 |
| 9999 | ☸️ 佛 |

A "day" is a local calendar day with at least one knock; missing a day resets
the streak to 1. The last 60 days of history are kept.

## Install

From this checkout (the profile links to the directory, so edits are live):

```sh
plugin_manager install_bundle target=<absolute path to this folder>
```

or from npm / a published release:

```sh
dsh plugin --profile <profile> add dsh-gongde@1.0.1
plugin_manager install_bundle target=dsh-gongde@1.0.1
```

Refresh the page after installing — the chip appears above the composer.

## Storage

`<DSH home>/gongde/<profile>/ledger.json`, written atomically. Shape:

```json
{ "version": 1, "total": 43, "day": "2026-12-04", "today": 12, "streak": 3,
  "days": { "2026-12-04": 12, "2026-12-03": 8 } }
```

Deleting that file resets your merit (and your rank). Uninstalling the plugin
leaves it in place, so reinstalling restores the ledger.

## Tests

```sh
node --test "tests/*.test.js"
```

26 tests: rank ladder, streak arithmetic, clamping, corrupted-ledger recovery,
tool/command registration, the property-map shape of `parameters`, disabled
mode, and a missing tools service.

## License

MIT.

更多插件 / More by krfenz: <https://krfenz.github.io/dsh-plugin-showcase/>
