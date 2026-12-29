# Roadmap

Syncra 2.2.0 adds Simple and Advanced interface modes and a bilingual in-app user guide to the rebuilt desktop app. The following ideas are directions, not commitments or dates. Priorities will follow user feedback and security needs.

## Distribution and packaging

- Optional OS-level package signing, such as a signed apt repository or an AppImage signature, in addition to the Sigstore-signed checksum manifest.
- Build-provenance attestations and reproducible release builds.
- Windows and macOS packages, and arm64 Linux builds.
- Flatpak, Snap, and RPM packages.
- Release channels and rollback for automatic updates, plus verification of Debian packages and other formats.

## Transfer engine

- A detailed preview manifest for dry runs, including per-file actions.
- More conflict policies and a per-file review step before mirror-mode deletion.
- Versioned backups and retention rules for overwritten files.
- Saved SSH connection profiles, key selection, and optional passphrase storage in the OS keychain.
- Configurable concurrency, IO priority, and scheduling windows.
- Reordering queued transfers and pause-all/resume-all controls.
- An include/exclude pattern editor with explanations and live matching previews.
- A command-line companion or headless mode that shares presets and schedules with the desktop app.

## Interface and workflow

- Import and export of settings, presets, and schedules.
- Context-sensitive links from individual options into the relevant user-guide sections.
- A watch mode that starts transfers when source files change.
- Per-file progress lists, transfer summaries, and copyable error details.
- History search by label, mode, status, and date, plus retention controls.
- Notification preferences per schedule and per transfer mode.
- Additional interface languages, starting with community-maintained catalogs in isolated locale files.
- Continued right-to-left and screen-reader testing for every new screen.
- High-contrast and reduced-motion refinements.

## Privacy and security

- An explicit setting to disable automatic update checks.
- More granular security documentation and threat modeling for the preload and IPC surface.
- Negative tests and fuzzing for IPC schemas and rsync argument construction.
- Expanded dependency and release-integrity checks.

## Developer experience

- More real-rsync integration tests, including interruption and permissions edge cases.
- Automated accessibility and locale-parity checks for both the app and the landing page.
- Localisation tooling for contributors adding new languages.
- More detailed contributor guides for the main-process services and engine.
- Better packaging smoke tests and platform-specific test matrices.

## Community

- A curated list of example schedules, presets, and filtering recipes.
- Translation review guidelines and a translator credit policy.
- Regular issue-triage and release-note summaries.
