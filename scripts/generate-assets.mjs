#!/usr/bin/env node
/**
 * Generates the application, tray, and landing-page images from one vector
 * source so every surface uses the same brand mark.
 *
 * Usage: npm run gen:assets
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const GLYPH_PATHS = [
  'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8',
  'M21 3v5h-5',
  'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16',
  'M8 16H3v5',
]

/**
 * Rounded gradient tile with the white refresh glyph used in the app.
 * Kept square at 1024 so downscaling stays sharp.
 */
function iconSvg({ inset = 64, tile = 896, radius = 268 } = {}) {
  const scale = 23
  const glyphOffset = (1024 - 24 * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <title>Syncra</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1024" y2="1024" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#6d5dfc"/>
      <stop offset="0.55" stop-color="#5b6ef8"/>
      <stop offset="1" stop-color="#2dd4bf"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1024" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.26"/>
      <stop offset="0.45" stop-color="#ffffff" stop-opacity="0.04"/>
      <stop offset="1" stop-color="#0b1020" stop-opacity="0.12"/>
    </linearGradient>
  </defs>
  <rect x="${inset}" y="${inset}" width="${tile}" height="${tile}" rx="${radius}" fill="url(#bg)"/>
  <rect x="${inset}" y="${inset}" width="${tile}" height="${tile}" rx="${radius}" fill="url(#sheen)"/>
  <rect x="${inset + 10}" y="${inset + 10}" width="${tile - 20}" height="${tile - 20}" rx="${radius - 10}"
        fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="4"/>
  <g transform="translate(${glyphOffset} ${glyphOffset}) scale(${scale})" fill="none" stroke="#ffffff"
     stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    ${GLYPH_PATHS.map((path) => `<path d="${path}"/>`).join('\n    ')}
  </g>
</svg>`
}

const iconSvgSource = iconSvg()

function logoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 1024 1024">
  <title>Syncra</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1024" y2="1024" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#6d5dfc"/>
      <stop offset="0.55" stop-color="#5b6ef8"/>
      <stop offset="1" stop-color="#2dd4bf"/>
    </linearGradient>
  </defs>
  <rect x="64" y="64" width="896" height="896" rx="268" fill="url(#bg)"/>
  <g transform="translate(236 236) scale(23)" fill="none" stroke="#ffffff" stroke-width="1.7"
     stroke-linecap="round" stroke-linejoin="round">
    ${GLYPH_PATHS.map((path) => `<path d="${path}"/>`).join('\n    ')}
  </g>
</svg>`
}

function ogSvg() {
  const tile = iconSvg({ inset: 0, tile: 1024, radius: 300 })
  // The tile is rendered separately and composited below; this SVG only holds
  // the backdrop and typography.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glowA" cx="0.88" cy="0.05" r="0.85">
      <stop offset="0" stop-color="#6d5dfc" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#6d5dfc" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="0.05" cy="1" r="0.8">
      <stop offset="0" stop-color="#2dd4bf" stop-opacity="0.32"/>
      <stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ink" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#d7d8ff"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#070a13"/>
  <rect width="1200" height="630" fill="url(#glowA)"/>
  <rect width="1200" height="630" fill="url(#glowB)"/>
  <g opacity="0.16" stroke="#ffffff" stroke-width="1">
    ${Array.from({ length: 12 }, (_, index) => `<line x1="${860 + index * 40}" y1="0" x2="${640 + index * 40}" y2="630"/>`).join('\n    ')}
  </g>
  <text x="96" y="132" font-family="DejaVu Sans, Verdana, sans-serif" font-size="22" font-weight="bold"
        letter-spacing="5" fill="#8c8cff">PRIVATE FILE SYNC STUDIO</text>
  <text x="92" y="262" font-family="DejaVu Sans, Verdana, sans-serif" font-size="112" font-weight="bold"
        fill="url(#ink)">Syncra</text>
  <text x="96" y="330" font-family="DejaVu Sans, Verdana, sans-serif" font-size="32" fill="#b7c2d9">
    Copy, mirror, verify, and schedule with rsync.
  </text>
  <g font-family="DejaVu Sans, Verdana, sans-serif" font-size="21" fill="#8892aa">
    <text x="96" y="502">Open source</text>
    <circle cx="238" cy="495" r="4" fill="#2dd4bf"/>
    <text x="262" y="502">GPL-3.0-or-later</text>
    <circle cx="516" cy="495" r="4" fill="#2dd4bf"/>
    <text x="540" y="502">English + Arabic</text>
  </g>
  <rect x="96" y="540" width="1008" height="1" fill="#ffffff" fill-opacity="0.1"/>
  <text x="96" y="584" font-family="DejaVu Sans, Verdana, sans-serif" font-size="20" fill="#6b7488">
    github.com/balnaimi/Syncra
  </text>
  <g transform="translate(896 148)">
    <rect width="196" height="196" rx="58" fill="#111729"/>
    <image href="data:image/svg+xml;base64,${Buffer.from(tile).toString('base64')}" x="14" y="14" width="168" height="168"/>
  </g>
</svg>`
}

async function writeText(path, content) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content, 'utf8')
}

async function renderSvg(svg, size, path, background = undefined) {
  await mkdir(dirname(path), { recursive: true })
  const pipeline = sharp(Buffer.from(svg)).resize(size, size, { fit: 'contain' })
  if (background) pipeline.flatten({ background })
  await pipeline.png({ compressionLevel: 9 }).toFile(path)
  console.log(`wrote ${path.replace(`${root}/`, '')}`)
}

async function main() {
  // App assets (also packaged through electron-builder extraResources).
  await writeText(join(root, 'resources/icon.svg'), iconSvgSource)
  await renderSvg(iconSvgSource, 1024, join(root, 'resources/icon.png'))
  await renderSvg(iconSvgSource, 32, join(root, 'resources/tray.png'))
  await renderSvg(iconSvgSource, 64, join(root, 'resources/tray@2x.png'))

  // Landing page assets.
  await writeText(join(root, 'site/public/favicon.svg'), logoSvg())
  await renderSvg(logoSvg(), 32, join(root, 'site/public/favicon-32.png'))
  await renderSvg(logoSvg(), 180, join(root, 'site/public/apple-touch-icon.png'))
  await renderSvg(logoSvg(), 192, join(root, 'site/public/icon-192.png'))
  await renderSvg(logoSvg(), 512, join(root, 'site/public/icon-512.png'))

  await mkdir(join(root, 'site/public'), { recursive: true })
  await sharp(Buffer.from(ogSvg()))
    .png({ compressionLevel: 9 })
    .toFile(join(root, 'site/public/og-image.png'))
  console.log('wrote site/public/og-image.png')
}

await main()
