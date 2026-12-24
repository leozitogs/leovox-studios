/** Liga o guarda da tela sem conexão (src/desplugou), depois que a página já
 *  carregou: ele nunca disputa rede com a abertura. Só no site publicado; no
 *  servidor de desenvolvimento ele atrapalharia mais do que ajuda. */
export function ligaGuarda() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const liga = () =>
    setTimeout(() => {
      // sem guarda o site funciona igual, só não tem tela própria offline
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }, 3000)
  if (document.readyState === 'complete') liga()
  else window.addEventListener('load', liga, { once: true })
}
