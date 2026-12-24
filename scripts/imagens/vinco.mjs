// As dobras do papel como tinta preta transparente: passam por cima de uma
// imagem ou de um vídeo sem mix-blend-mode, que refaria a folha a cada
// quadro da travessia dos Pilares.
//   node scripts/imagens/vinco.mjs
import sharp from 'sharp'

const [w, h] = [1120, 700]
const { data } = await sharp('public/textures/texture-paper.jpg')
  .resize(Math.round(w * 1.5))
  .extract({ left: 280, top: 140, width: w, height: h })
  .greyscale()
  // a fibra fina não aparece sobre a imagem e só pesaria
  .blur(2)
  .normalise()
  .raw()
  .toBuffer({ resolveWithObject: true })

const fora = Buffer.alloc(w * h * 4)
for (let i = 0; i < w * h; i++) {
  const claro = data[i] / 255
  // sombra da dobra em preto, luz da dobra em branco, meio-tom livre
  const sombra = Math.max(0, 0.6 - claro) * 0.2
  const luz = Math.max(0, claro - 0.8) * 0.35
  const tom = luz > sombra ? 255 : 0
  fora.set([tom, tom, tom, Math.round(Math.min(0.09, Math.max(sombra, luz)) * 255)], i * 4)
}
const r = await sharp(fora, { raw: { width: w, height: h, channels: 4 } })
  .webp({ quality: 40, alphaQuality: 45, effort: 6 })
  .toFile('public/textures/vinco-papel.webp')
console.log(`vinco-papel.webp ${(r.size / 1024) | 0} KB`)
