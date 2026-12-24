// Refaz as versões leves das imagens pesadas, a partir dos originais.
//   node scripts/imagens/leves.mjs
// AVIF pra quem lê, com o WebP ou o JPEG de reserva (--papel, --papel-dois e
// --predios em tokens.css). No celular o papel vai em 2560 px.

import { statSync } from 'node:fs'
import sharp from 'sharp'

const P = 'public'
const papel = () => sharp(`${P}/textures/texture-paper.png`).flatten({ background: '#ffffff' })
const avif = { quality: 50, effort: 5 }

const PECAS = [
  ['textures/texture-paper.avif', () => papel().avif(avif)],
  ['textures/texture-paper-celular.avif', () => papel().resize(2560).avif(avif)],
  [
    'textures/texture-paper-two.avif',
    () => sharp(`${P}/textures/texture-paper-two.png`).avif(avif),
  ],
  [
    'textures/texture-paper-two.webp',
    () =>
      sharp(`${P}/textures/texture-paper-two.png`).webp({
        quality: 55,
        alphaQuality: 65,
        effort: 6,
        smartSubsample: true,
      }),
  ],
  ['background/bg-predios.avif', () => sharp(`${P}/background/bg-predios.webp`).avif(avif)],
  [
    'branding/typography/leovox-grafism.webp',
    () =>
      sharp(`${P}/branding/typography/leovox-grafism.png`).webp({
        quality: 75,
        alphaQuality: 70,
        effort: 6,
      }),
  ],
  [
    'branding/mascot/mascot-full-body/mascot-hero-fallback-celular.webp',
    () =>
      sharp(`${P}/branding/mascot/mascot-full-body/mascot-hero-fallback.webp`)
        .resize(1920)
        .webp({ quality: 82, alphaQuality: 85, effort: 6 }),
  ],
  [
    'textures/selo-disco-celular.webp',
    () => sharp(`${P}/textures/selo-disco.webp`).resize(640).webp({ quality: 84, effort: 6 }),
  ],
  [
    'components/component-globe.webp',
    () => sharp(`${P}/components/component-globe.png`).webp({ lossless: true, effort: 6 }),
  ],
]

for (const [destino, fazer] of PECAS) {
  await fazer().toFile(`${P}/${destino}`)
  console.log(`${Math.round(statSync(`${P}/${destino}`).size / 1024)} KB  ${destino}`)
}
