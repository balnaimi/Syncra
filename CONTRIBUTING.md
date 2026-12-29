# Contributing to Syncra

Thanks for taking the time to improve Syncra. Bug reports, documentation fixes, translations, tests, and focused pull requests are all welcome.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). By submitting a contribution, you agree that it may be distributed under the project's license, [GPL-3.0-or-later](LICENSE).

## Before you start

- Search [existing issues](https://github.com/balnaimi/Syncra/issues) and [discussions](https://github.com/balnaimi/Syncra/discussions) first.
- For security vulnerabilities, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
- For larger changes, open an issue or start a discussion to agree on the approach before writing a large patch.

## Development setup

Syncra targets Linux and is built with Electron, React, TypeScript, and Vite.

Requirements:

- Node.js 22.22.2+, 24.15+, or 26+ (the range supported by the Sigstore client); CI and `.node-version` use Node 26.
- npm with access to the repository's lockfile.
- `git`.
- A working rsync 3.1 or newer for development and integration tests. Most distributions package it; on Debian/Ubuntu: `sudo apt-get install rsync`.
- For the end-to-end tests: a display server. On headless machines, use `xvfb-run`.

Install and run:

```bash
git clone https://github.com/balnaimi/Syncra.git
cd Syncra
npm ci
npm run dev
```

If Electron's binary was not downloaded during installation, run `node node_modules/electron/install.js` and try again.

The landing page has its own lockfile and dependencies:

```bash
npm --prefix site install
npm --prefix site run dev
```

## Useful commands

| Command                           | Purpose                                                                       |
| --------------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`                     | Start the app with Electron and Vite in development mode.                     |
| `npm run build`                   | Build the main, preload, and renderer bundles.                                |
| `npm run lint`                    | Run Biome on the repository.                                                  |
| `npm run lint:fix`                | Apply Biome's safe fixes and formatting.                                      |
| `npm run typecheck`               | Type-check the main, web, and test TypeScript projects.                       |
| `npm test`                        | Run unit and integration tests with Vitest.                                   |
| `npm run test:e2e`                | Build the app and run the Playwright Electron tests.                          |
| `npm run build:rsync`             | Build the bundled rsync 3.5.3 binary from a checksum-verified source tarball. |
| `npm run gen:assets`              | Regenerate app, tray, favicon, and Open Graph images.                         |
| `npm run capture:screenshots`     | Build the app and refresh the screenshots used by the README and site.        |
| `npm run package:linux`           | Build Linux AppImage and Debian packages.                                     |
| `npm --prefix site run typecheck` | Type-check the landing page.                                                  |
| `npm --prefix site run build`     | Build the landing page into `site/dist`.                                      |

On a headless Linux machine, run the end-to-end suite with:

```bash
xvfb-run -a npm run test:e2e
```

## Engineering guidelines

### Code

- Keep TypeScript strict; prefer clear types over casts, and validate data that crosses the IPC boundary with zod.
- Keep Electron security settings intact: context isolation, renderer sandboxing, no Node.js integration, restricted navigation, and the content security policy.
- Pass rsync arguments as an array. Do not introduce a shell invocation around user input.
- Keep user-visible strings in the translation catalogs. The English catalog is the source of truth and the Arabic catalog must stay in key parity.
- Add or update tests for behavior you change. Engine changes should be covered by the real-rsync integration tests when possible.
- Use test temp directories and example paths only. Do not add personal paths, tokens, or private data to tests, screenshots, or fixtures.

### Translations and right-to-left layout

- English is the default interface language. Do not introduce operating-system-locale detection that changes that default.
- Arabic lives only in `locales/ar.json` (desktop app) and `site/src/locales/ar.json` (landing page). It is loaded separately and must not be copied into components, tests, or documentation.
- Update both languages when adding or changing user-facing text. The translation tests verify key parity, placeholder alignment, and that Arabic script does not appear outside the translation files.
- Check that new UI remains usable in right-to-left layouts: use logical CSS properties, keep technical values (paths, versions, IP addresses) readable, and verify focus order and layout in Arabic.

### UI and accessibility

- Match the existing design tokens and components.
- Preserve keyboard access and visible focus states.
- Label icon-only controls and provide text alternatives for meaningful images.
- Avoid color-only status indicators and respect reduced-motion preferences.

### Website

- The site is a separate Vite + React project in `site/`.
- Keep visible copy in `site/src/locales/en.json` and `site/src/locales/ar.json`.
- When the UI changes, refresh the screenshots with `npm run capture:screenshots`; the script writes to both `docs/screenshots` and `site/public/screenshots`.
- Keep the base path at `/Syncra/` so GitHub Pages links continue to work.

## Commit and pull request process

- Small, focused pull requests are easiest to review.
- Conventional commit messages such as `feat: ...`, `fix: ...`, `docs: ...`, and `chore: ...` are encouraged.
- Add an entry under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for user-visible changes.
- Fill out the pull request template, including the testing and checklist sections.
- Make sure the following pass before requesting review:

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm --prefix site run typecheck
npm --prefix site run build
```

- Changes that affect the interface should also pass `npm run test:e2e`.

Please do not commit generated output, caches, release artifacts, or secrets. Build output, `node_modules`, `.cache`, and local environment files are ignored by Git.

## Maintainer release process

Releases follow [Semantic Versioning](https://semver.org/). A release is prepared from `main` by running the release script, which updates the version in the app and site manifests and lockfiles, moves the `Unreleased` changelog entries into a dated version section, commits the change, and creates an annotated `vX.Y.Z` tag. Pushing the tag starts the release workflow, which runs the checks, builds the Linux packages, generates `SHA256SUMS` with the bundled rsync source, signs it with Sigstore keyless signing, and uploads all assets to a draft release. The draft is published only after every asset and the signature are attached. Published releases are immutable; if a correction is needed, publish a new patch version instead of moving or deleting the tag.

Do not edit a published release's artifacts; publish a new patch version instead. See [ROADMAP.md](ROADMAP.md) for planned work.
