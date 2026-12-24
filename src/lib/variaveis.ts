// Quem anima por variável CSS escreve só em quem usa o valor. As variáveis
// de quadro a quadro são registradas sem herança (@property, no CSS de cada
// cena): herdadas, cada passo da câmera recalculava o painel inteiro, com o
// recorte do papel junto, e o celular caía pra 20 quadros por segundo.

type Alvo = HTMLElement | SVGElement

/** Devolve quem escreve a variável nesses elementos, e só quando ela muda. */
export function escreve(alvos: Iterable<Alvo | null | undefined>, nome: string) {
  const vivos = [...alvos].filter((a): a is Alvo => Boolean(a))
  let atual: string | null = null
  return (valor: string | null) => {
    if (valor === atual) return
    atual = valor
    for (const a of vivos) {
      if (valor === null) a.style.removeProperty(nome)
      else a.style.setProperty(nome, valor)
    }
  }
}
