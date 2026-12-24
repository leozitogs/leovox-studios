// Um trabalho na tira: a evidência dominante num cartão de papel
// pendurado por fita, grande o bastante pra ser a peça da tela. O nome
// não cobre a peça: vive numa ficha de parede, como a ficha de museu
// presa embaixo da obra. Durante a travessia a ficha fica recolhida
// atrás do cartão; quando a tira assenta no trabalho, ela desliza pra
// fora. Sem parágrafo: se o trabalho precisa de texto pra se explicar,
// ainda não é a melhor evidência. Enquanto o trabalho real não chega, o
// cartão é um placeholder declarado (data-placeholder), nunca um case
// falso. O cartão é folha solta: cursor e câmera o balançam, e a ficha
// balança junto.

import type { CSSProperties } from 'react'
import type { FrenteInfo, Trabalho } from '../frentes'
import { rasgoEmVolta } from '../rasgo'

type Props = {
  readonly frente: FrenteInfo
  readonly trabalho: Trabalho
  readonly ordem: string
  readonly indice: number
}

// Cada cartão pega um recorte diferente do scan de papel, pra tira não
// parecer o mesmo template repetido.
const RECORTES = ['12% 18%', '78% 64%', '34% 88%', '91% 9%', '55% 41%', '8% 72%']

const PROPORCAO = { paisagem: 16 / 10, retrato: 4 / 5 } as const

export function TrabalhoPainel({ frente, trabalho, ordem, indice }: Props) {
  const placeholder = !trabalho.midia
  const tituloId = `tr-titulo-${trabalho.id}`
  const papel = {
    '--papel-pos': RECORTES[indice % RECORTES.length],
    '--papel-giro': indice % 2 === 0 ? '1' : '-1',
  } as CSSProperties

  return (
    <article
      className={`pl-painel tr-trabalho tr-trabalho--${trabalho.formato}${indice % 2 ? ' tr-trabalho--espelho' : ''}`}
      data-panel-kind="trabalho"
      data-panel-id={trabalho.id}
      data-frente={frente.id}
      data-trabalho={trabalho.id}
      data-placeholder={placeholder ? 'true' : 'false'}
      aria-labelledby={tituloId}
      style={papel}
    >
      {/* marca d'água da frente: tinta cheia quase do tom do palco, sem
          contorno, só no primeiro trabalho (duas vizinhas se sobreporiam) */}
      {ordem.endsWith('.1') ? (
        <span className="tr-fantasma" aria-hidden="true">
          {frente.ancora}
        </span>
      ) : null}

      <figure className="tr-cartao" data-folha="cartao">
        <span className="tr-sombra" aria-hidden="true" />

        {/* a ficha vem antes da mídia na pilha: recolhida, ela some atrás
            do cartão e deixa só a borda do papel à mostra */}
        <div className="tr-info tr-ficha">
          <div className="tr-topo">
            <p className="tr-ordem">{ordem}</p>
            {trabalho.repositorio ? (
              <a
                className="tr-link"
                href={trabalho.repositorio}
                target="_blank"
                rel="noopener"
                draggable={false}
                aria-label={`Ver no GitHub: ${trabalho.titulo}, abre em nova aba`}
              >
                Ver no GitHub
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2 10 10 2M3.5 2H10v6.5" />
                </svg>
              </a>
            ) : null}
          </div>
          <h4 className="tr-titulo" id={tituloId}>
            <span className="tr-marca">{trabalho.titulo}</span>
          </h4>
          <p className="tr-tipo">
            {trabalho.tipo} · {trabalho.ano}
          </p>
          {trabalho.anotacao ? <p className="tr-anotacao">{trabalho.anotacao}</p> : null}
        </div>

        <div className="tr-midia">
          {trabalho.midia ? (
            <div
              className="tr-papel"
              style={{ clipPath: rasgoEmVolta(indice * 17 + 5, PROPORCAO[trabalho.formato]) }}
            >
              <div className={`tr-impresso${trabalho.midia.inteira ? ' is-inteira' : ''}`}>
                {trabalho.midia.kind === 'video' ? (
                  <video
                    data-poster={trabalho.midia.poster}
                    muted
                    loop
                    playsInline
                    preload="none"
                    aria-label={trabalho.midia.alt}
                  >
                    {/* sem o segundo media: navegador que não lê media em vídeo
                        fica com o arquivo grande */}
                    <source src={trabalho.midia.src} media="(min-width: 768px)" />
                    <source src={trabalho.midia.celular ?? trabalho.midia.src} />
                  </video>
                ) : (
                  <img
                    src={trabalho.midia.src}
                    alt={trabalho.midia.alt}
                    loading="lazy"
                    draggable={false}
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="tr-ph" aria-hidden="true">
              <span className="tr-ph-ancora">{frente.ancora}</span>
            </div>
          )}
          {/* a peça também abre o repositório. Quem navega por teclado ou
              leitor de tela já tem o link da ficha: este não se repete */}
          {trabalho.repositorio ? (
            <a
              className="tr-abre"
              href={trabalho.repositorio}
              target="_blank"
              rel="noopener"
              draggable={false}
              tabIndex={-1}
              aria-hidden="true"
            />
          ) : null}
        </div>
        <span className="tr-fita tr-fita--a" aria-hidden="true" />
        <span className="tr-fita tr-fita--b" aria-hidden="true" />
        {placeholder ? (
          <figcaption className="tr-ph-legenda">
            Placeholder · {trabalho.formato === 'paisagem' ? '16:10' : '4:5'}
          </figcaption>
        ) : null}
      </figure>
    </article>
  )
}
