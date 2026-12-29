# Changelog

All notable changes to Syncra are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

[Unreleased]: https://github.com/balnaimi/Syncra/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/balnaimi/Syncra/releases/tag/v2.0.0
