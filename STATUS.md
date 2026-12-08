# dsh-gongde · 状态

插件目录：`plugins/fun/dsh-gongde`（乐子类）

## 交付

- 本地 git：`main`，commit `d58cb07`（1.0.1，双语显示名）（未推 GitHub、未投稿，要公开说一声）
- 测试：`node --test "tests/*.test.js"` → 26 pass / 0 fail
- 打包：`npm pack --dry-run` → 12 files / 14.6 kB

## 宿主状态（2026-12-04 已验证）

- profile：`dsh-gongde` 在 `dependencies` 与 `bundles` 里，link 指向本目录；
  `cordis.patch.yml` 有一行 `- id: gongde / disabled: false`
- dsh-market：`state: live, hot: true`，diagnostics 无 finding
- 实际调用 `gongde_knock` 返回：
  `🪘 咚——功德 +1（累计 1）… 境界：🫠 凡人`
  → 宿主半在跑，账本已落盘
- 账本：`G:\AIApp\dsh\home\gongde\desktop\ledger.json`
  （与 aegis 的 `home\aegis\...` 完全分开）

## 已知边界

- dock 面板 UI 需要刷新页面后人工确认（`🪘 功德 N` 胶囊 + `▾` 账本）。
- 木鱼音是 WebAudio 合成，浏览器要求用户手势后才允许发声；首次点击即解锁。
- 未发布 npm。
