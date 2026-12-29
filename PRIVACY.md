# Privacy Policy

**Effective date:** 2026-12-29

Syncra is a local desktop application. It does not require an account, does not include telemetry or analytics, and does not send information about you, your files, or your usage to the project or its maintainer.

## What Syncra stores on your computer

Syncra keeps its data in the Electron user-data directory. On Linux this is usually `~/.config/Syncra` and may be relocated by setting `XDG_CONFIG_HOME`.

That directory contains:

- **Settings** — language, theme, interface mode, close behavior, notification preference, and whether automatic updates are enabled.
- **Transfer history** — source and destination paths, transfer mode, status, file counts, byte counts, timings, optional labels, and error details for recent transfers.
- **Presets and schedules** — saved transfer requests, names, cron expressions, and enabled state.
- **Logs** — a local `syncra.log` file with startup information, warnings, and errors. Log messages can include file paths and rsync error output.
- **Standard Electron profile data** — Chromium caches, local storage, cookies, and related files that Electron creates for the application window. Syncra's own interface preferences are stored in this profile.

None of this data is transmitted automatically. You can clear transfer history from within the app, and you can delete the user-data directory to remove all stored information. Removing the application alone does not necessarily delete that directory.

## Sigstore trust cache

When Syncra verifies a signed update, its Sigstore client caches public trust metadata in the platform data directory, typically `~/.local/share/sigstore-js` on Linux. This cache contains public certificate and transparency-log metadata, not your files, usage data, or personal information. It can be removed at any time; it is recreated the next time a signature is verified.

## Network requests

Syncra works offline. It makes network requests only for the following purposes:

1. **Update checks.** At launch, and when you select **Check for updates**, the app requests the latest release metadata from `https://api.github.com/repos/balnaimi/Syncra/releases/latest`. The request includes the app version in its `User-Agent` header. The response is used only to show whether a newer version exists and to display release notes. The request does not include your files or usage data. GitHub handles the request under the [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
2. **Automatic updates.** On a packaged Linux AppImage, when **Install updates automatically** is enabled and a newer release exists, the app downloads `SHA256SUMS`, `SHA256SUMS.sigstore.json`, and the AppImage asset from this repository's GitHub Releases. To verify the signature it retrieves Sigstore's public trusted-root metadata from `https://tuf-repo-cdn.sigstore.dev` and caches it as described above. You can turn automatic installation off under **Settings → Updates**; that stops the update downloads and signature checks, while release checks continue. Release downloads do not include your files or usage data. GitHub and Sigstore handle these requests under their own privacy policies.
3. **Remote transfers you request.** If you configure an SSH or `rsync://` source or destination, file data and transfer metadata are sent to the remote host you specify, using the tools and credentials you configure. Syncra does not proxy or retain that traffic.
4. **Links you open.** The app can open links to the project's GitHub repository, issues, license, and releases in your default browser. Your browser's privacy practices apply to those visits.

There is no crash reporting, advertising, telemetry, session recording, or third-party analytics in the application.

## Notifications

If you enable desktop notifications and close the window while keeping Syncra running in the background, the operating system may display local notifications for transfer and schedule events. These notifications are generated locally. Syncra does not use a push notification service.

## Website

The project website at <https://balnaimi.github.io/Syncra/> is a static site hosted by GitHub Pages. It does not include analytics, tracking pixels, or advertising. The site stores only your interface language preference in your browser's local storage. Like any website, GitHub Pages may log visitors' IP addresses and request metadata under GitHub's privacy policy.

## Third-party components

Syncra bundles third-party software, including rsync and the Electron runtime. The bundled rsync binary has no network capability of its own beyond the transfers it is asked to perform. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for component notices.

## Changes

If this policy changes, the updated version will be published in this repository with a new effective date. Because Syncra has no server-side service, changes to the desktop application's behavior require a new release.

## Contact

Questions or concerns about privacy can be sent to [bghub@balnaimi.com](mailto:bghub@balnaimi.com).
