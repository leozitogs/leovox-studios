import { useEffect, useState } from 'react'

/** A pessoa pediu menos movimento no sistema? Acompanha a troca ao vivo. */
export function useMovimentoCalmo() {
  const [calmo, setCalmo] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mudou = () => setCalmo(mq.matches)
    mq.addEventListener('change', mudou)
    return () => mq.removeEventListener('change', mudou)
  }, [])
  return calmo
}
