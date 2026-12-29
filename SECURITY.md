# Security Policy

Syncra handles file paths, local files, and optionally remote hosts. Reports involving the desktop application, its Electron configuration, its IPC boundary, its packaging, or its release workflows are welcome.

## Supported versions

| Version          | Supported |
| ---------------- | --------- |
| 2.2.x            | Yes       |
| Earlier versions | No        |

Security fixes will be released for the current minor version.

## Reporting a vulnerability

Please do not open a public issue for a suspected vulnerability.

- **Preferred:** use GitHub's private vulnerability reporting on the [Security tab](https://github.com/balnaimi/Syncra/security/advisories/new).
- **Alternative:** email [bghub@balnaimi.com](mailto:bghub@balnaimi.com) with the details.

Useful reports include:

- the Syncra version and Linux distribution;
- a description of the impact and the affected component;
- steps to reproduce, or a proof of concept;
- whether the issue requires local access, a malicious file, a remote endpoint, or user interaction;
- any relevant logs or configuration details, with secrets removed.

I aim to acknowledge reports within three business days and to keep reporters informed while a fix is developed. Please allow time for a release before public disclosure. If you want credit, let me know how you would like to be named; I will not publish your identity without permission.

## Scope

In scope:

- the Electron main process, preload bridge, renderer, and IPC validation;
- the rsync argument builder, process handling, and transfer validation;
- update checks, Sigstore signature verification, the automatic AppImage installer, external-link handling, and the local settings/history store;
- packaging configuration, bundled resources, and release workflows;
- the project website's front-end code.

Out of scope:

- vulnerabilities in rsync, Electron, Chromium, Node.js, or other dependencies that are not caused or amplified by Syncra's configuration. Report those upstream; a Syncra-specific report is still welcome if our integration makes the issue exploitable.
- issues that require an already-compromised computer, a modified application binary, or an attacker who can edit the user's files or SSH configuration;
- issues that require an attacker to control the GitHub repository or release workflow, or to compromise GitHub or Sigstore infrastructure itself.

## Security design

Syncra uses the following defenses:

- **Renderer isolation.** `contextIsolation` is enabled, Node.js integration is disabled, and the renderer runs with Electron's sandbox.
- **Minimal preload API.** The renderer can call only the typed methods exposed by the preload bridge; there is no generic IPC or Node.js access.
- **Validated IPC.** Incoming IPC payloads are validated with zod schemas, including transfer requests, settings, presets, schedules, and file identifiers.
- **Strict content security policy.** The renderer loads only bundled assets. It does not load remote scripts, styles, or frames.
- **Restricted navigation and linking.** New windows are denied; navigating away is blocked; external links open in the operating system browser only for `http` and `https` URLs.
- **Permission handler.** Renderer permission requests are denied except for clipboard writes needed by the interface.
- **Safer rsync invocation.** Argument arrays are passed directly to `spawn` without a shell, user paths are separated from options with `--`, and optional SSH commands are validated before use.
- **Local data.** Settings, history, presets, and schedules are stored locally. There is no telemetry and no account system.

Custom SSH commands are an explicit feature: if you enter a command, Syncra will use it as the remote shell for rsync. Only configure commands you trust.

## Supply chain

- Releases are built from tagged source in GitHub Actions.
- Each release's `SHA256SUMS` file is signed with Sigstore keyless signing through the workflow's GitHub OIDC identity. The signer is pinned to the release workflow at the released tag and to the GitHub Actions OIDC issuer; the signature is recorded in the public Rekor transparency log.
- Releases include `SHA256SUMS.sigstore.json`, and the release notes include a `cosign verify-blob` command that pins both the certificate identity and the issuer.
- Syncra's automatic updater verifies the Sigstore bundle for the release tag being installed, then verifies the downloaded AppImage against the signed SHA-256 digest before atomically replacing the file. It accepts release assets only from this repository's GitHub Releases and is available only for packaged Linux AppImages.
- Automatic installation is enabled by default and can be disabled under **Settings → Updates**. Update checks still run at launch.
- These are keyless Sigstore signatures over the release manifest rather than OS-vendor code-signing certificates. The signature authenticates every asset listed in `SHA256SUMS`.
- The bundled rsync binary is compiled from a checksum-verified upstream tarball; the matching source is attached to every release.
- Published releases are immutable. The release workflow uploads assets to a draft and makes the draft public only after all assets are assembled and signed.
- Build-time dependencies are audited, and transitive tooling is pinned to patched versions with `npm overrides` where upstream packages lag.
- CodeQL, dependency review, Dependabot, and secret scanning are configured for the repository.

### Verifying a release

Download `SHA256SUMS`, `SHA256SUMS.sigstore.json`, and the package you want to verify from the same GitHub Release. For release tag `<tag>`:

```bash
cosign verify-blob --bundle SHA256SUMS.sigstore.json \
  --certificate-identity "https://github.com/balnaimi/Syncra/.github/workflows/release.yml@refs/tags/<tag>" \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  SHA256SUMS
sha256sum --check SHA256SUMS
```

`cosign` must report a valid signature for the workflow identity and tag. A signature made by a different workflow, repository, tag, or OIDC issuer is not accepted by the command above or by Syncra's updater. The updater uses the Sigstore trusted root distributed through Sigstore's TUF repository.

## Contact

For non-security questions, use [GitHub Issues](https://github.com/balnaimi/Syncra/issues). For security matters, use the private reporting channel above.
