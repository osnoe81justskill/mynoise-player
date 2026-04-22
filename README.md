# myNoise Player

A beautiful, lightweight Windows desktop client for [mynoise.net](https://mynoise.net).
Streams the original high-quality audio directly from myNoise's public CDN and
reproduces every feature of the web site inside a Liquid Glass UI built on
Tauri 2 + Svelte.

> All audio rights belong to Dr. Ir. Stéphane Pigeon, creator of
> [myNoise.net](https://mynoise.net). This project is an independent desktop
> wrapper — it does not bundle audio and requires an internet connection.

## Features

- **Single-file launch.** Native Windows `.exe` / `.msi` via Tauri.
- **Catalog of 120+ generators** from the author's soundscape list,
  searchable, filterable by category, with favourites.
- **Any URL** — paste a mynoise.net link, incl. `custom.php` composites and
  `?l=` preset-encoded shares, and it just works.
- **10-band EQ** with the original coloured sliders and labels pulled from
  the page.
- **Seamless A/B scheduling** — the exact formula myNoise uses on the web,
  reimplemented on Web Audio so there are zero audible loops.
- **Presets** — core (White / Pink / Brown / Zero), per-generator curated
  presets from the page, and your own saved mixes.
- **Animation modes** — Soft, Hard, Solo, Duo, Trio, Quad.
- **Stereo width** — Mono / Narrow / Normal / Wide.
- **Tape speed & transpose** — slowdown from 0.25× to 2.5×, semitone
  transpose, and a pitch-remix button.
- **iEQ calibration** with Balanced/Full compensation.
- **Sleep timer** with gentle fade-out.
- **Meditation bell** — random interval or pomodoro.
- **System tray** — hide to tray, play/pause and mini-player menu items.
- **Custom theme** — user-chosen background and logo, accent colour,
  glass tint & blur, dark / light / auto.
- **RU / EN** interface.
- **Keyboard shortcuts** compatible with myNoise's original hotkeys
  (`p`, `space`, `r`, `w`, `n`, `b`, `z`, `a`, `d`, `s`, `t`, `l`, `o`,
  `g`, `k`, `j`, `0-9`).

## Development

```sh
pnpm install
pnpm tauri dev
```

Run tests:

```sh
pnpm test
pnpm check   # svelte-check typecheck
```

## Release builds

Pushes to `main` trigger a GitHub Actions job that builds a Windows `.msi`
installer, an NSIS `*-setup.exe`, and the raw portable `mynoise-player.exe`.
Artifacts are attached to the workflow run.
