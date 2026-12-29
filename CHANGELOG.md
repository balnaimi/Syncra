# Changelog

All notable changes to Syncra are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.2.0] - 2026-12-29

### Added

- A Simple interface, enabled by default, that narrows the transfer screen to Copy and Sync with safe default options.
- An Advanced mode that keeps every transfer option, automation page, and history view, selected from a persistent switch at the top of the sidebar.
- A bilingual in-app user guide covering quick start, modes, existing files, verification, remote folders, schedules, presets, history, troubleshooting, and updates.
- A **Help → User guide** menu item and a command-palette action for switching between Simple and Advanced modes.

### Changed

- Sidebar navigation, the command palette, and view handling now follow the selected interface mode; advanced-only pages return to the transfer screen when Simple mode is selected.
- Simple-mode requests always run with default options and leave the advanced draft untouched.
- The collapsible **Advanced options** group inside the advanced transfer form is now **More options**, and the destructive sync confirmation uses wording that fits both modes.
- The landing page describes the two interface modes and the built-in guide.

## [2.1.0] - 2026-12-29

### Added

- The standard GNU GPLv3 `LICENSE` text and a `NOTICE` file that records the copyright and the GPL-3.0-or-later choice.
- Sigstore keyless signing of release checksums through the GitHub Actions OIDC identity. Every release now includes `SHA256SUMS.sigstore.json` alongside `SHA256SUMS`.
- Verified automatic AppImage updates. A packaged AppImage downloads a newer release only after verifying its Sigstore bundle and SHA-256 digest, then replaces itself atomically and prompts for a restart.
- An **Install updates automatically** setting, a manual **Install update** action, and visible installing, installed, and failure states in Settings.
- Tests for the Sigstore verifier, signer identity and tag policy, checksum parsing, update installation, permission preservation, and tamper rejection.

### Changed

- Update checks retain the release tag and report whether the current build can install updates.
- The release workflow publishes through a draft release and makes it public only after assets are assembled and signed; releases are immutable once published.
- Update and security documentation covers signed releases, manual verification with `cosign`, and the automatic update flow.
- The landing page highlights Sigstore-signed releases and verified automatic updates in both languages.
- GitHub now detects the repository license as GPL-3.0 while the project metadata continues to declare GPL-3.0-or-later.

### Security

- Automatic updates accept assets only from this repository's GitHub Releases, verify the Sigstore bundle against the expected release workflow identity and tag, require a checksum for the exact architecture, and reject tampered downloads before replacing the AppImage.
- Update downloads are written to a temporary file in the AppImage directory, verified, and then atomically renamed with the existing executable permissions preserved.
- Added the `sigstore` 5.0.3 client (Apache-2.0) and its transitive dependencies; `npm audit` still reports zero known vulnerabilities.

### Fixed

- Creating a schedule no longer shows it twice when the scheduler's change event arrives before the create response.

## [2.0.0] - 2026-12-29

### Added

- A complete desktop transfer workspace with copy, mirror, and move modes.
- Conflict policies for overwrite, skip existing, backup-and-replace, and keep-newer.
- Live transfer progress with speed, ETA, current file, queue management, pause, resume, cancel, and retry.
- Checksum comparison, verify-after-transfer, and dry-run previews.
- Cron schedules for recurring transfers, reusable presets, and a searchable local history with CSV export.
- Local, SSH, and `rsync://` endpoints, excludes, compression, bandwidth limits, and a validated custom SSH command.
- A command palette, light/dark/system themes, desktop notifications, tray support, close-to-background behavior, and single-instance handling.
- An English-first interface with an isolated Arabic translation and a complete right-to-left layout.
- GitHub Releases update checks and an engine diagnostic panel.
- Linux AppImage and Debian packages with checksums and a bundled rsync 3.5.3 build.
- A GitHub Pages landing page with English and Arabic versions.

### Changed

- Rebuilt the application on Electron 45, React 19, TypeScript 7, Vite 8, and Tailwind CSS 4.
- Replaced the styling and component layer with a token-based design system, shared primitives, and responsive layouts.
- Reorganized the main process into focused services for jobs, transfers, history, presets, schedules, settings, updates, and localization.
- Moved all icon, tray, favicon, and social images to a single generated brand source.

### Fixed

- Canceling a job after it had been paused now terminates the rsync process reliably.
- Live progress now works with older system rsync releases (such as 3.2.x) that omit the byte suffix and use lowercase speed units.
- Rapid updates to the source and destination fields no longer drop one of the values.
- The History search field no longer places text under the search icon.
- The renderer stays responsive while transfers run in the background.
- The test suites now cover cancel-after-pause, queue behavior, settings, schedules, presets, updates, translation parity, and real rsync integration.

### Security

- Hardened the Electron window with sandboxing, context isolation, disabled Node.js integration, a strict content security policy, and restricted navigation and external links.
- Validated IPC requests with zod schemas and exposed only a typed preload bridge.
- Added checksum-verified source builds for the bundled rsync and attached the matching source tarball to releases.
- Added CI, CodeQL, dependency review, Dependabot, and release workflows.
- Pinned patched versions of transitive build-tool dependencies, including tar, minimatch, and semver.

### Documentation

- Added the README, GPL-3.0-or-later license, privacy policy, security policy, third-party notices, contributing guide, code of conduct, roadmap, support guide, and release changelog.

[Unreleased]: https://github.com/balnaimi/Syncra/compare/v2.2.0...HEAD
[2.2.0]: https://github.com/balnaimi/Syncra/releases/tag/v2.2.0
[2.1.0]: https://github.com/balnaimi/Syncra/releases/tag/v2.1.0
[2.0.0]: https://github.com/balnaimi/Syncra/releases/tag/v2.0.0
