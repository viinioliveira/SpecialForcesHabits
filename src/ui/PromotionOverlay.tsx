import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { getMeta, setMeta } from '../db/repo'
import { rankInfo } from '../domain/ranks'
import { RankInsignia } from './components/RankInsignia'

type Change = { kind: 'up' | 'down'; level: number } | null

/** Tela cheia de promoção/rebaixamento ao detectar mudança desde a última vez vista. */
export function PromotionOverlay({ level }: { level: number }) {
  const [change, setChange] = useState<Change>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const last = await getMeta<number>('lastSeenLevel')
      if (cancelled) return
      if (last === undefined) await setMeta('lastSeenLevel', level)
      else if (level > last) setChange({ kind: 'up', level })
      else if (level < last) setChange({ kind: 'down', level })
    })()
    return () => {
      cancelled = true
    }
  }, [level])

  const close = async () => {
    if (change) await setMeta('lastSeenLevel', change.level)
    setChange(null)
  }

  return (
    <AnimatePresence>
      {change && (
        <motion.div
          role="dialog"
          aria-label={change.kind === 'up' ? 'Promoção' : 'Rebaixamento'}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-night px-8 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            initial={{ scale: 0.4, rotate: -8, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ type: 'spring', damping: 12, stiffness: 140, delay: 0.15 }}
            className="grid size-40 place-items-center border border-line bg-surface"
          >
            <RankInsignia level={change.level} size={120} />
          </motion.div>
          <motion.p
            initial={{ letterSpacing: '1em', opacity: 0 }}
            animate={{ letterSpacing: '0.3em', opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.3 }}
            className={`font-hud text-4xl font-bold ${change.kind === 'up' ? 'text-accent' : 'text-loss'}`}
          >
            {change.kind === 'up' ? 'PROMOTED' : 'DEMOTED'}
          </motion.p>
          <p className="font-hud text-2xl font-semibold uppercase">{rankInfo(change.level).name}</p>
          <p className="text-sm text-muted">Toque para continuar</p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
