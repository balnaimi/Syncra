# Syncra

**Private file sync studio — copy, mirror, move, verify, and schedule with rsync.**

[![CI](https://github.com/balnaimi/Syncra/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/balnaimi/Syncra/actions/workflows/ci.yml)
[![Release](https://github.com/balnaimi/Syncra/actions/workflows/release.yml/badge.svg)](https://github.com/balnaimi/Syncra/actions/workflows/release.yml)
[![Latest release](https://img.shields.io/github/v/release/balnaimi/Syncra?label=release)](https://github.com/balnaimi/Syncra/releases/latest)
[![License: GPL-3.0-or-later](https://img.shields.io/badge/license-GPL--3.0--or--later-blue.svg)](LICENSE)
[![Website](https://img.shields.io/badge/website-balnaimi.github.io%2FSyncra-4f46e5.svg)](https://balnaimi.github.io/Syncra/)

Syncra is an offline-first desktop studio for copying, mirroring, and moving files with rsync. It puts the engine behind a focused Electron interface with live progress, conflict policies, verification, schedules, presets, and history. English is the default interface language; Arabic can be selected at any time from an isolated translation file, with a complete right-to-left layout.

Version 2.2.0 adds Simple and Advanced interface modes and a bilingual in-app user guide. Syncra opens in Simple mode, with Copy and Sync as the primary actions, and switches to the full set of options at any time. It is built with Electron 45, React 19, TypeScript 7, Vite 8, Tailwind CSS 4, and rsync 3.5.3.

> **A personal project, shared openly.** Syncra is my own file-transfer tool, built for my needs and as a way to learn software development. I shared it in case someone else wants something similar or wants to learn from it. It is shaped by my own needs rather than everyone else's, so it may not cover every workflow; use it, learn from it, or adapt it as you like. Syncra is free software under GPL-3.0-or-later; see [License](#license).

<p align="center">
  <img src="docs/screenshots/transfer-light.png" alt="Syncra transfer screen in the light theme" width="900" />
</p>

<p align="center"><sub>Advanced mode is shown. Syncra opens in Simple mode; switch at the top of the sidebar.</sub></p>

## Features

- **Simple and Advanced modes** — Simple mode keeps the transfer screen to Copy and Sync. Switch from the top of the sidebar at any time; Advanced adds Move, conflict rules, verification, exclusions, bandwidth limits, custom SSH commands, schedules, presets, and history. Syncra remembers the choice.
- **Built-in user guide** — a bilingual guide inside the app explains the workflow, modes, verification, remote transfers, automation, troubleshooting, and updates.
- **Three transfer modes** — copy, mirror, and move.
- **Conflict policies** — overwrite, skip existing files, keep a backup of replaced files, or keep only newer files.
- **Live control** — a queue with progress, speed, ETA, current file, pause, resume, cancel, and retry.
- **Integrity checks** — checksum comparison, verify-after-transfer, and a preview mode that writes nothing.
- **Schedules and presets** — cron schedules for recurring jobs and reusable presets for common transfers.
- **Local history** — searchable results with file counts, sizes, and durations, plus CSV export.
- **Local and remote paths** — local folders, SSH hosts, and `rsync://` remotes, with excludes, compression, bandwidth limits, and a custom SSH command.
- **Private by design** — no accounts, cloud storage, telemetry, or analytics.
- **Signed releases and updates** — release checksums are signed with Sigstore; the AppImage verifies that signature and the download checksum before replacing itself, and automatic installation can be turned off.
- **English and Arabic** — English is the default; the Arabic interface is a separate JSON catalog with full RTL support.
- **Secure Electron defaults** — sandboxed renderer, context isolation, a typed preload bridge, zod-validated IPC, a strict CSP, and restricted navigation and permissions.

## Download

Linux x64 packages are published on the [Releases page](https://github.com/balnaimi/Syncra/releases/latest):

- **AppImage** — portable, single file.
- **Debian package** — installs with your package manager.

```bash
# AppImage
chmod +x syncra-<version>-x86_64.AppImage
./syncra-<version>-x86_64.AppImage

# Debian package
sudo apt install ./syncra_<version>_amd64.deb
```

Every release includes a `SHA256SUMS` file, its Sigstore bundle `SHA256SUMS.sigstore.json`, and the matching rsync source archive. The checksum file is signed with Sigstore keyless signing by the release workflow, and packaged AppImages verify the same signature and checksums before installing an automatic update. Verify the signed manifest before installing a download manually:

```bash
TAG=v2.2.0
cosign verify-blob --bundle SHA256SUMS.sigstore.json \
  --certificate-identity "https://github.com/balnaimi/Syncra/.github/workflows/release.yml@refs/tags/${TAG}" \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  SHA256SUMS
sha256sum --check SHA256SUMS
```

Replace `TAG` with the release being verified. The signer identity is tied to the release workflow and its tag, so a signature from another tag or workflow is rejected. See [SECURITY.md](SECURITY.md) for the verification model.

Packaged AppImages check GitHub Releases at launch. When **Install updates automatically** is enabled (the default), Syncra downloads a newer release, verifies the Sigstore signature on `SHA256SUMS` and the AppImage's SHA-256 digest, replaces the AppImage atomically, and shows a restart prompt. The AppImage must be writable in its current location. You can disable automatic installation under **Settings → Updates**; Debian packages and platforms without AppImage support are updated through the package manager or a manual download.

Release builds bundle rsync 3.5.3, so a separate installation is not required. If the bundled engine cannot run, Syncra can use a compatible system rsync (3.1 or newer). The app needs a Linux desktop environment and the platform libraries required by Electron.

## Screenshots

| Live transfers                                           | Schedules                                              |
| -------------------------------------------------------- | ------------------------------------------------------ |
| ![Live transfer progress](docs/screenshots/activity.png) | ![Scheduled transfers](docs/screenshots/schedules.png) |

| Arabic interface (RTL)                                                          | Dark theme                                                                    |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| ![Syncra in Arabic with right-to-left layout](docs/screenshots/transfer-ar.png) | ![Syncra transfer form in the dark theme](docs/screenshots/transfer-dark.png) |

More images are in [docs/screenshots](docs/screenshots).

## How it works

Syncra runs rsync as a child process and parses its output. The main process owns the queue, schedules, history, presets, settings, and update checks; the renderer is a sandboxed React interface that talks to it through a narrow preload bridge. File transfers never pass through JavaScript memory or a Syncra server.

Transfer requests are validated on both sides. Options map to rsync arguments, source and destination paths are passed after `--`, and the app never invokes a shell for a transfer. The engine supports local transfers and remote paths that rsync understands.

## Development

### Requirements

- Node.js 22.22.2+, 24.15+, or 26+ — the range supported by the Sigstore client. CI uses Node 26, and `.node-version` pins the major version.
- npm.
- git.
- rsync 3.1 or newer for development and integration tests.
- A display server for Electron end-to-end tests; use `xvfb-run` on headless machines.

```bash
git clone https://github.com/balnaimi/Syncra.git
cd Syncra
npm ci
npm run dev
```

If Electron's binary was not downloaded by the install step, run `node node_modules/electron/install.js`.

### Commands

| Command                       | Description                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| `npm run dev`                 | Start the Electron app with Vite.                                                     |
| `npm run build`               | Build the main, preload, and renderer bundles.                                        |
| `npm run lint`                | Run Biome on the repository.                                                          |
| `npm run typecheck`           | Type-check the main, web, and test projects.                                          |
| `npm test`                    | Run unit and integration tests.                                                       |
| `npm run test:e2e`            | Build the app and run Playwright Electron tests.                                      |
| `npm run build:rsync`         | Build the bundled rsync from the pinned source tarball.                               |
| `npm run package:linux`       | Produce AppImage and Debian packages in `release/`.                                   |
| `npm run gen:assets`          | Regenerate icons, tray images, favicons, and the Open Graph image.                    |
| `npm run capture:screenshots` | Refresh README and website screenshots from the running app.                          |
| `npm run release -- patch`    | Cut a release commit and tag (also accepts `minor`, `major`, or an explicit version). |

The release packages include rsync only when `resources/rsync/rsync` exists. To reproduce a release locally:

```bash
npm run build:rsync
npm run package:linux
```

The rsync build downloads the upstream tarball, verifies its pinned SHA-256 digest, compiles it from source, and keeps the source archive beside the binary. The build is intentionally minimal and links only against the host C library; SSH transport uses the system OpenSSH client. See [`scripts/build-rsync.sh`](scripts/build-rsync.sh).

### Tests

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm --prefix site run typecheck
npm --prefix site run build
```

Integration tests exercise the engine against a real rsync binary. The end-to-end suite launches the Electron app with isolated profile directories and a temporary display:

```bash
xvfb-run -a npm run test:e2e
```

### Website

The landing page is an independent Vite + React project in [`site/`](site/):

```bash
npm --prefix site install
npm --prefix site run dev
npm --prefix site run build
```

It is deployed to GitHub Pages by the [`pages.yml`](.github/workflows/pages.yml) workflow. The production site lives at <https://balnaimi.github.io/Syncra/>.

## Project structure

```text
src/
  main/       Electron main process, rsync engine, IPC, and services
  preload/    Typed bridge exposed to the renderer
  renderer/   React 19 + Tailwind CSS 4 interface
  shared/     Types, zod schemas, and validation shared across processes
locales/      en.json and ar.json (the Arabic catalog is loaded on demand)
tests/        Vitest unit and integration tests, plus Playwright E2E tests
site/         Independent Vite + React landing page
scripts/      Asset generation, rsync build, screenshots, release tooling
docs/         Screenshots and supporting documentation
licenses/     Third-party license texts
resources/    App icon, tray images, and the optional bundled rsync
```

## Security and privacy

Syncra is a local application. It has no account system and sends no telemetry. On launch it checks GitHub Releases for a newer version, and it displays the result in Settings. When automatic updates are enabled for a packaged AppImage, it also downloads and verifies a newer release through GitHub and Sigstore's public trust infrastructure. Transfer data goes only to the destinations you choose.

The Electron window runs with `contextIsolation`, sandboxing, Node.js integration disabled, a strict content security policy, and a permission handler that denies everything except the clipboard write used by the UI. IPC payloads are validated, external links are restricted to `http` and `https`, and navigation is blocked. See [SECURITY.md](SECURITY.md) for the security policy and [PRIVACY.md](PRIVACY.md) for the privacy details.

Please report vulnerabilities privately through the [Security tab](https://github.com/balnaimi/Syncra/security/advisories/new) or by emailing [bghub@balnaimi.com](mailto:bghub@balnaimi.com).

## Translations

English is the default language in code and on first launch, independent of the operating system locale. The English catalog lives in [`locales/en.json`](locales/en.json); the Arabic catalog lives only in [`locales/ar.json`](locales/ar.json) and is loaded over IPC when selected. The landing page has its own pair of catalogs under [`site/src/locales`](site/src/locales).

The test suite verifies translation key parity, placeholder consistency, and that Arabic script does not appear in source code or documentation outside those files. When adding interface text, update both catalogs and check the RTL layout. More guidance is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Releases and versioning

Syncra follows [Semantic Versioning](https://semver.org/). Every release has a GitHub Release, a changelog entry, Linux packages, a signed checksum file, and the matching rsync source archive. The full history is in [CHANGELOG.md](CHANGELOG.md).

Pushing a `vMAJOR.MINOR.PATCH` tag starts the release workflow. The workflow validates that the tag matches `package.json`, runs the checks, builds the packages, signs `SHA256SUMS` with Sigstore keyless signing, and uploads every asset to a draft release before making it public. Published releases are immutable; corrections ship in a new patch release. Maintainers prepare releases with:

```bash
npm run release -- patch
git push origin main --follow-tags
```

CI, CodeQL, dependency review, and Dependabot are configured under [`.github/`](.github/).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md) first. Use [GitHub Discussions](https://github.com/balnaimi/Syncra/discussions) for questions and [Issues](https://github.com/balnaimi/Syncra/issues) for reproducible bugs and feature requests.

## License

Syncra is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

Syncra is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE) for the full text.

The bundled rsync is also licensed under GPL-3.0-or-later. Its source is attached to every release, and the corresponding source for Syncra is this repository. Third-party components and license texts are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Credits

Syncra is built on [rsync](https://rsync.samba.org/), [Electron](https://www.electronjs.org/), [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [lucide](https://lucide.dev/), [Radix UI](https://www.radix-ui.com/), and [Sigstore](https://www.sigstore.dev/). Typefaces are Geist and Noto Sans Arabic, distributed under the SIL Open Font License.

Questions, bug reports, and release announcements: [bghub@balnaimi.com](mailto:bghub@balnaimi.com) · [Website](https://balnaimi.github.io/Syncra/) · [Releases](https://github.com/balnaimi/Syncra/releases)
