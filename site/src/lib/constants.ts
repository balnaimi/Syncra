import packageJson from '../../../package.json'

export const APP_NAME = 'Syncra'
export const APP_VERSION = packageJson.version
export const RSYNC_VERSION = '3.5.3'
export const LICENSE_ID = 'GPL-3.0-or-later'
export const AUTHOR_EMAIL = 'bghub@balnaimi.com'

export const REPOSITORY_URL = 'https://github.com/balnaimi/Syncra'
export const WEBSITE_URL = 'https://balnaimi.github.io/Syncra/'
export const RELEASES_URL = `${REPOSITORY_URL}/releases`
export const LATEST_RELEASE_URL = `${REPOSITORY_URL}/releases/latest`
export const RELEASE_URL = `${REPOSITORY_URL}/releases/tag/v${APP_VERSION}`
export const APPIMAGE_URL = `${REPOSITORY_URL}/releases/download/v${APP_VERSION}/syncra-${APP_VERSION}-x86_64.AppImage`
export const DEB_URL = `${REPOSITORY_URL}/releases/download/v${APP_VERSION}/syncra_${APP_VERSION}_amd64.deb`
export const CHECKSUMS_URL = `${REPOSITORY_URL}/releases/download/v${APP_VERSION}/SHA256SUMS`
export const SIGNATURE_URL = `${REPOSITORY_URL}/releases/download/v${APP_VERSION}/SHA256SUMS.sigstore.json`
export const SOURCE_URL = `${REPOSITORY_URL}/tree/v${APP_VERSION}`
export const CHANGELOG_URL = `${REPOSITORY_URL}/blob/main/CHANGELOG.md`
export const LICENSE_URL = `${REPOSITORY_URL}/blob/main/LICENSE`
export const PRIVACY_URL = `${REPOSITORY_URL}/blob/main/PRIVACY.md`
export const SECURITY_URL = `${REPOSITORY_URL}/security/policy`
export const CONTRIBUTING_URL = `${REPOSITORY_URL}/blob/main/CONTRIBUTING.md`
export const ISSUES_URL = `${REPOSITORY_URL}/issues`
export const NOTICES_URL = `${REPOSITORY_URL}/blob/main/THIRD_PARTY_NOTICES.md`
