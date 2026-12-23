# OCHAGWU Focus Timer

A polished, fully offline Pomodoro-style study timer with streaks, built by
**Isaac Ochagwu Ijachi**.

Study in focused rounds, rest on purpose, and keep the streak green.

## Features

- 🎯 Focus / ☕ short break / 🌿 long break rounds with a progress ring
- Customisable durations, sessions-before-long-break, and daily goal
- Current-task label so every round has a purpose
- Session history, day streak 🔥, total focus minutes, daily-goal bar
- 28-day green-grid history (greener = more sessions)
- Gentle chime + vibration at the end of each round
- Accessible: large touch targets, focus outlines, labelled controls,
  font-scaling friendly layout
- **Fully offline. No account, no ads, no tracking, no permissions.**
  Settings and history never leave the device.

## Run it

- Web: open `index.html` in any browser (no build step, no dependencies).
- Android: install the APK from `builds/` (see below), or build it yourself.

## Tests

```bash
node tests/test_focus.js   # 27 tests, pure core logic in focus-core.js
```

## Android build (Google Play standard)

Package `com.isaac.ochagwufocustimer`, version 1.1 (code 2),
targetSdk 36 (Android 16 — required for new Play submissions since
31 Aug 2026), minSdk 24, adaptive icon with monochrome layer, no
permissions, cleartext traffic disabled.

```bash
BUNDLETOOL_JAR=/path/to/bundletool.jar ./android/build-apk.sh
```

This produces a test APK and a Play-format Android App Bundle (.aab).
By default both are **debug-signed** (direct install/testing only, not
Play-uploadable). For a Play release, point `FOCUS_KEYSTORE`,
`FOCUS_KS_PASS`, `FOCUS_KEY_ALIAS` and `FOCUS_KEY_PASS` at the release
upload keystore, which is kept outside this repository.

Store assets (512×512 icon, 1024×500 feature graphic, phone screenshots)
are in `store/`. Privacy policy text is in `PRIVACY.md`; the draft Play
store listing, Data safety answers and content-rating answers are in
`STORE-LISTING.md`.

## Licence

MIT — original code and artwork by Isaac Ochagwu Ijachi. No third-party
assets, fonts, SDKs or APIs are used.

## Version 1.1 — Christmas seasonal theme

A festive Christmas theme (seasonal banner with countdown, holiday colours
and gentle falling snow) appears automatically from **1 to 27 December** and
switches itself off on **28 December** — same shared `seasonal.js` on
Android and Windows, respecting reduced-motion settings. Core behaviour is
unchanged. Version notes: "New in version 1.1: a festive Christmas theme with a seasonal banner, holiday colours and gentle falling snow from 1 to 27 December. It switches off automatically on 28 December. Everything else works exactly as before."
