// O porteiro da manutenção: com ele ligado, qualquer página do site responde
// 503 com a "Rebobinando" (src/rebobinando). Desligado por padrão, como o da
// senha; pra ligar, ver o comentário no wrangler.jsonc.
//
// Não é segredo, é aviso: os arquivos do site seguem públicos. Pra fechar de
// verdade, com senha, o porteiro é o index.ts.

type Ativos = { fetch(request: Request): Promise<Response> }
type Env = { ASSETS: Ativos }

/** Quem volta depois de meia hora não perde nada. Buscador também lê isto: é
 *  o que diz que o site não sumiu. */
const VOLTA_EM = '1800'

/** Arquivo tem extensão; página não tem, ou é .html. */
export const ehPagina = (caminho: string) =>
  !/\.[a-z0-9]+$/i.test(caminho) || /\.html$/i.test(caminho)

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (!ehPagina(url.pathname)) return env.ASSETS.fetch(request)

    // sem o .html: com ele, a hospedagem responde um redirecionamento
    const tela = await env.ASSETS.fetch(new Request(new URL('/manutencao', url)))
    const saida = new Response(request.method === 'HEAD' ? null : tela.body, {
      status: 503,
      headers: tela.headers,
    })
    saida.headers.set('Content-Type', 'text/html; charset=utf-8')
    saida.headers.set('Cache-Control', 'no-store')
    saida.headers.set('Retry-After', VOLTA_EM)
    // validador de cache faria o navegador guardar a tela no lugar do site
    saida.headers.delete('ETag')
    return saida
  },
}
