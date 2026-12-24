// O compactador Brotli do Node, pra quem não tem o módulo no Python (woff2.py).
// Lê os bytes da entrada e devolve compactado (c) ou aberto (d).
import { brotliCompressSync, brotliDecompressSync, constants as c } from 'node:zlib'

const pedacos = []
for await (const p of process.stdin) pedacos.push(p)
const dados = Buffer.concat(pedacos)
process.stdout.write(
  process.argv[2] === 'd'
    ? brotliDecompressSync(dados)
    : brotliCompressSync(dados, {
        params: {
          [c.BROTLI_PARAM_MODE]: c.BROTLI_MODE_FONT,
          [c.BROTLI_PARAM_QUALITY]: 11,
          [c.BROTLI_PARAM_LGWIN]: 22,
          [c.BROTLI_PARAM_SIZE_HINT]: dados.length,
        },
      }),
)
