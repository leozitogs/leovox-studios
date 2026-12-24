// Quem carrega imagem de fundo pelo JavaScript pede o mesmo arquivo que o CSS
// escolheu (--papel e --predios em tokens.css), senão ela baixa duas vezes.

import { ehCelular } from '../hooks/useCelular'

// um pixel: navegador que diz conhecer AVIF mas não abre cai na reserva
const PIXEL =
  'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAABwAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAkbWRhdBIACgc4AAaQENBpMg8f8mKE4AAWAACQNY48fWQ='

function abreAvif(): Promise<boolean> {
  if (!CSS.supports('background-image', "image-set(url('a.avif') type('image/avif'))"))
    return Promise.resolve(false)
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
    img.src = PIXEL
  })
}

/** O endereço do papel e dos prédios neste navegador e nesta tela. */
export async function fundos(): Promise<string[]> {
  if (!(await abreAvif())) return ['/textures/texture-paper.jpg', '/background/bg-predios.webp']
  const celular = ehCelular()
  return [
    celular ? '/textures/texture-paper-celular.avif' : '/textures/texture-paper.avif',
    '/background/bg-predios.avif',
  ]
}
