import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build, defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { EMAIL } from './src/lib/contato'

/** Empacota um arquivo num script só, pra morar dentro do HTML. */
async function embute(entrada: string, define: Record<string, string> = {}): Promise<string> {
  const saida = await build({
    configFile: false,
    logLevel: 'error',
    define,
    build: { write: false, lib: { entry: entrada, formats: ['iife'], name: 'tela' } },
  })
  const [pacote] = [saida].flat()
  if (!pacote || !('output' in pacote)) throw new Error(`Sem saída para ${entrada}`)
  return pacote.output[0].code.replaceAll('</script', '<\\/script')
}

/** Põe a tela de quebra do site (src/queda) dentro das duas páginas, logo
 *  depois da raiz do React: ela tem que existir antes de qualquer script. */
function telaDeQueda(): Plugin {
  const raiz = '<div id="root"></div>'
  return {
    name: 'leovox-tela-de-queda',
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        if (!html.includes(raiz)) throw new Error('Página sem a raiz do React')
        const tela = readFileSync(resolve(__dirname, 'src/queda/queda.html'), 'utf8')
        const motor = await embute(resolve(__dirname, 'src/queda/motor.ts'))
        return html.replace(
          raiz,
          () => `${raiz}\n${tela.replaceAll('%EMAIL%', EMAIL)}<script>${motor}</script>`,
        )
      },
    },
  }
}

/** Escreve o /sw.js com a lista do que a tela sem conexão precisa: a página,
 *  os pacotes dela (o 3D também) e as duas fontes que ela usa. */
function guardaSemConexao(): Plugin {
  const fixos = [
    '/fonts/Anton/Anton-Regular.woff2',
    '/fonts/Schoolbell/Schoolbell-Regular.woff2',
    '/fonts/Montserrat/Montserrat-VariableFont_wght.woff2',
    '/textures/reticula-canto-preta.webp',
    '/favicon/favicon.svg',
  ]
  return {
    name: 'leovox-guarda-sem-conexao',
    apply: 'build',
    async writeBundle(opcoes, pacote) {
      const lista = new Set<string>()
      const junta = (nome: string) => {
        const p = pacote[nome]
        if (p?.type !== 'chunk' || lista.has(`/${nome}`)) return
        lista.add(`/${nome}`)
        p.viteMetadata?.importedCss.forEach((css) => lista.add(`/${css}`))
        ;[...p.imports, ...p.dynamicImports].forEach(junta)
      }
      const entrada = Object.values(pacote).find(
        (p) => p.type === 'chunk' && p.isEntry && p.facadeModuleId?.endsWith('sem-conexao.html'),
      )
      if (!entrada) throw new Error('Build sem a página sem-conexao.html')
      junta(entrada.fileName)
      const saida = opcoes.dir ?? resolve(__dirname, 'dist')
      const tudo = ['/sem-conexao.html', ...lista, ...fixos]
      // muda qualquer arquivo guardado, muda a versão e o navegador troca
      const versao = createHash('sha256')
      for (const url of tudo) versao.update(url).update(readFileSync(resolve(saida, `.${url}`)))
      const codigo = await embute(resolve(__dirname, 'src/desplugou/guarda.sw.ts'), {
        __GUARDADOS__: JSON.stringify(tudo),
        __VERSAO__: JSON.stringify(versao.digest('hex').slice(0, 12)),
      })
      writeFileSync(resolve(saida, 'sw.js'), codigo)
    },
  }
}

// Porta fixa 5173: o Claude Code valida sempre no servidor existente,
// nunca sobe uma instância própria (regra 3 do contrato de trabalho).
// O modo "isolado" (porta 5174, sem HMR) serve a uma segunda sessão de
// trabalho em paralelo: a página não recarrega sozinha quando a outra
// sessão salva um arquivo; o código novo entra no próximo carregamento.
export default defineConfig(({ mode }) => ({
  plugins: [react(), telaDeQueda(), guardaSemConexao()],
  server:
    mode === 'isolado'
      ? { port: 5174, strictPort: true, hmr: false }
      : { port: 5173, strictPort: true },
  build: {
    rollupOptions: {
      // build multipagina: a home, a cena 404 (servida pela
      // hospedagem em qualquer URL quebrada)
      input: {
        main: resolve(__dirname, 'index.html'),
        notfound: resolve(__dirname, '404.html'),
        // a que o navegador guarda pra quando a internet cai
        semconexao: resolve(__dirname, 'sem-conexao.html'),
        // a que responde 503 quando o site fecha pra manutenção (worker/manutencao.ts)
        manutencao: resolve(__dirname, 'manutencao.html'),
      },
    },
  },
}))
