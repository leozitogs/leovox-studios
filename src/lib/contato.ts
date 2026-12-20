// Os canais oficiais da Leovox, num lugar só.

export const EMAIL = 'studiosleovox@gmail.com'

/** Abre o Gmail já na tela de escrever, com a Leovox no destinatário. */
export const GMAIL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}`

const NUMERO = '5581984539741'
const MENSAGEM = 'Oi! Vim pelo site da Leovox e quero conversar sobre um projeto.'

/** Abre a conversa no WhatsApp com a primeira frase já escrita. */
export const WHATSAPP = `https://wa.me/${NUMERO}?text=${encodeURIComponent(MENSAGEM)}`
