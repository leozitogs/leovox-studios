// Fotografa cada #id de um HTML gerado (stickers, texturas da TV) com
// fundo transparente: node scripts/stickers/foto.mjs <html> <saida> <id...>
import { chromium } from 'playwright'
const [html, out, ...nomes] = process.argv.slice(2)
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 })
await p.goto('file:///' + html.replace(/\\/g, '/'))
await p.evaluate(() => globalThis.document.fonts.ready)
await p.waitForTimeout(300)
for (const n of nomes)
  await p.locator('#' + n).screenshot({ path: `${out}/${n}.png`, omitBackground: true })
await b.close()
