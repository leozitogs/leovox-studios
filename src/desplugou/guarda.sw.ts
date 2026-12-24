// O guarda (service worker) da tela sem conexão. Faz uma coisa só: guarda a
// "Desplugou" na primeira visita e a entrega quando uma página não abre por
// falta de rede. O resto do site passa direto, sem cache nem atraso.
//
// O Vite empacota este arquivo como /sw.js e troca os dois nomes abaixo
// (vite.config.ts). Pra tirar o guarda do ar um dia, publique um sw.js que
// chama registration.unregister(): apagar o arquivo não basta.

declare const __GUARDADOS__: string[]
declare const __VERSAO__: string

type Evento = Event & { waitUntil(p: Promise<unknown>): void }
type Pedido = Evento & { request: Request; respondWith(r: Promise<Response>): void }

const guarda = self as unknown as {
  addEventListener(tipo: 'install' | 'activate', f: (e: Evento) => void): void
  addEventListener(tipo: 'fetch', f: (e: Pedido) => void): void
  skipWaiting(): Promise<void>
}

const PREFIXO = 'leovox-desplugou-'
const CAIXA = PREFIXO + __VERSAO__
const PAGINA = '/sem-conexao.html'

/** A hospedagem redireciona .html pro endereço curto, e o navegador recusa
 *  uma resposta redirecionada como página: a cópia sai limpa. */
async function limpa(url: string): Promise<Response> {
  // o que tem hash no nome nunca muda: aproveita o que a visita já baixou
  const r = await fetch(url, { cache: url.startsWith('/assets/') ? 'default' : 'no-cache' })
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return new Response(await r.blob(), {
    headers: { 'Content-Type': r.headers.get('Content-Type') ?? 'text/html; charset=utf-8' },
  })
}

guarda.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const caixa = await caches.open(CAIXA)
      await Promise.all(__GUARDADOS__.map(async (url) => caixa.put(url, await limpa(url))))
      await guarda.skipWaiting()
    })(),
  )
})

guarda.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nomes) =>
        Promise.all(
          nomes.filter((n) => n.startsWith(PREFIXO) && n !== CAIXA).map((n) => caches.delete(n)),
        ),
      ),
  )
})

const guardado = async (url: string) => {
  const r = await (await caches.open(CAIXA)).match(url)
  return r ?? Response.error()
}

guarda.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).catch(() => guardado(PAGINA)))
    return
  }
  const url = new URL(request.url)
  if (url.origin === location.origin && !url.search && __GUARDADOS__.includes(url.pathname))
    e.respondWith(fetch(request).catch(() => guardado(url.pathname)))
})
