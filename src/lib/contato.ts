// Os canais oficiais da Leovox, num lugar só.

export const EMAIL = 'contato@leovox.com.br'

const NUMERO = '5581984539741'
const MENSAGEM = 'Oi! Vim pelo site da Leovox e quero conversar sobre um projeto.'

/** Abre a conversa no WhatsApp com a primeira frase já escrita. */
export const WHATSAPP = `https://wa.me/${NUMERO}?text=${encodeURIComponent(MENSAGEM)}`
