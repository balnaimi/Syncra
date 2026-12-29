# Third-Party Notices

Syncra is licensed under the GNU General Public License, version 3 or (at your option) any later version. It also includes or depends on the third-party components listed below. Full license texts for the components marked with a file can be found in the `licenses/` directory of this repository and of packaged releases.

This file is a summary. Where a component's own license requires the inclusion of a copyright notice and permission notice, those notices are provided in the corresponding file under `licenses/` or in the upstream distribution.

## Bundled desktop runtime and engine

| Component                      | Version                         | License                       | Notices and source                                                  |
| ------------------------------ | ------------------------------- | ----------------------------- | ------------------------------------------------------------------- |
| Electron                       | 45.8.2                          | MIT                           | `licenses/Electron-LICENSE`                                         |
| Chromium (and bundled Node.js) | As shipped with Electron 45.8.2 | Multiple open-source licenses | `licenses/Chromium-LICENSES.html`                                   |
| rsync                          | 3.5.3                           | GPL-3.0-or-later              | `resources/rsync/COPYING`; source tarball attached to every release |

### rsync

Release builds bundle an rsync 3.5.3 executable built from the upstream source release tarball. The upstream tarball is downloaded from <https://download.samba.org/pub/rsync/src/>, checked against a pinned SHA-256 digest, and compiled without modification using the flags recorded in [`scripts/build-rsync.sh`](scripts/build-rsync.sh). The binary links against the host C library and uses the host's OpenSSH client for SSH transport.

rsync is distributed under the GNU General Public License, version 3 or (at your option) any later version. Its copyright is held by Andrew Tridgell, Wayne Davison, and other contributors; see the source package for the full copyright notices.

The complete corresponding source for the bundled rsync build is the unmodified upstream tarball `rsync-3.5.3.tar.gz` attached to each Syncra release. The source is also available from <https://download.samba.org/pub/rsync/src/>.

### Electron and Chromium

Electron is distributed under the MIT license. Chromium is distributed under a combination of open-source licenses, including the BSD-style Chromium license, the MIT license, and other licenses for bundled components. Electron's release archive includes the full Chromium/Node.js third-party license file, which is redistributed in every Syncra package.

## Application libraries

| Component                                                                                           | Version             | License    | License text                     |
| --------------------------------------------------------------------------------------------------- | ------------------- | ---------- | -------------------------------- |
| React                                                                                               | 19.3.1              | MIT        | `licenses/React-LICENSE`         |
| React DOM                                                                                           | 19.3.1              | MIT        | `licenses/ReactDOM-LICENSE`      |
| i18next                                                                                             | 27.2.17             | MIT        | `licenses/i18next-LICENSE`       |
| react-i18next                                                                                       | 18.0.5              | MIT        | `licenses/React-i18next-LICENSE` |
| zustand                                                                                             | 5.1.1               | MIT        | `licenses/zustand-LICENSE`       |
| lucide-react                                                                                        | 1.96.0              | ISC        | `licenses/lucide-react-LICENSE`  |
| Radix UI primitives (`@radix-ui/react-dialog`, `@radix-ui/react-switch`, `@radix-ui/react-tooltip`) | 1.3.8, 1.4.8, 1.5.3 | MIT        | `licenses/Radix-LICENSE`         |
| croner                                                                                              | 11.2.1              | MIT        | `licenses/croner-LICENSE`        |
| semver                                                                                              | 7.8.6               | ISC        | `licenses/semver-LICENSE`        |
| zod                                                                                                 | 4.6.7               | MIT        | `licenses/zod-LICENSE`           |
| sigstore (and its `@sigstore/*` components)                                                         | 5.0.3               | Apache-2.0 | `licenses/sigstore-LICENSE`      |
| Tailwind CSS                                                                                        | 4.3.5               | MIT        | `licenses/Tailwind-LICENSE`      |
| Vite (runtime helpers in built assets)                                                              | 8.4.6               | MIT        | `licenses/Vite-LICENSE`          |

The landing page uses the same React, React DOM, Lucide, Tailwind CSS, and Vite packages. It additionally uses the fonts listed below.

### Sigstore

Syncra uses the `sigstore` JavaScript client (5.0.3) to verify release signatures. The client and its `@sigstore/*` components are distributed under the Apache License 2.0; the license text is in `licenses/sigstore-LICENSE`. The client also depends on TUF and HTTP client libraries, including `tuf-js`, `make-fetch-happen`, and their transitive dependencies, under the MIT, ISC, BSD-2-Clause, and BlueOak-1.0.0 licenses. Each dependency carries its own license notice in its npm package, and those packages are included in packaged Syncra builds. The Sigstore project is maintained by the Sigstore Authors at <https://github.com/sigstore>.

## Fonts

| Font                      | License                   | License text                        |
| ------------------------- | ------------------------- | ----------------------------------- |
| Geist Variable            | SIL Open Font License 1.1 | `licenses/Geist-OFL.txt`            |
| Geist Mono Variable       | SIL Open Font License 1.1 | `licenses/Geist-Mono-OFL.txt`       |
| Noto Sans Arabic Variable | SIL Open Font License 1.1 | `licenses/Noto-Sans-Arabic-OFL.txt` |

The font files are distributed through the `@fontsource-variable` packages and are bundled locally; no font CDN is loaded at runtime.

## Build and test tools

The following tools are used to build, test, and package Syncra but are not part of the desktop application's runtime dependencies: electron-vite, Vite, TypeScript, Vitest, Playwright, Playwright's Electron driver, Biome, sharp, electron-builder, and their transitive dependencies. Each is distributed under its own license in its source repository.

## Source and license inquiries

The Syncra source, including the corresponding source for the GPL-licensed application, is available at <https://github.com/balnaimi/Syncra>. The rsync source archive is attached to each release and can also be obtained from <https://download.samba.org/pub/rsync/src/>.

If you need a specific source file or notice that is not included in a package, email [bghub@balnaimi.com](mailto:bghub@balnaimi.com).
