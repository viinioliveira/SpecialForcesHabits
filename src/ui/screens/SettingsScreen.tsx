import { useState, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { exportBackup, importBackup } from '../../db/backup'
import { addLeave, MAX_LEAVES_PER_YEAR, removeLeave } from '../../db/repo'
import { useAppData } from '../../db/useAppData'
import { todayISO } from '../../domain/dates'
import { Button } from '../components/Button'
import { Card } from '../components/Card'

export function SettingsScreen() {
  const data = useAppData()
  const today = todayISO()
  const lastBackup = useLiveQuery(async () => (await db.meta.get('lastBackup'))?.value as string | undefined, [])
  const [leaveDate, setLeaveDate] = useState(today)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const year = leaveDate.slice(0, 4)
  const leavesThisYear = (data?.leaves ?? []).filter((l) => l.date.startsWith(year)).map((l) => l.date).sort()
  const isOnLeave = leavesThisYear.includes(leaveDate)

  const run = async (fn: () => Promise<void>, ok: string) => {
    try {
      await fn()
      setMessage({ tone: 'ok', text: ok })
    } catch (e) {
      setMessage({ tone: 'error', text: (e as Error).message })
    }
  }

  const doExport = () =>
    run(async () => {
      const json = await exportBackup()
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `habitos-backup-${today}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'Backup exportado. Guarde o arquivo em Arquivos ou no iCloud.')

  const doImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!window.confirm('Isso substitui todos os dados atuais pelos do arquivo. Continuar?')) return
    await run(async () => importBackup(await file.text()), 'Backup importado com sucesso.')
  }

  const toggleLeave = () =>
    isOnLeave
      ? run(() => removeLeave(leaveDate, today), 'Licença removida.')
      : run(() => addLeave(leaveDate, today), 'Licença registrada.')

  return (
    <div className="space-y-4">
      <h1 className="font-hud text-2xl font-bold tracking-widest uppercase">Ajustes</h1>

      {message && (
        <p
          role="status"
          className={`border p-3 text-sm ${
            message.tone === 'ok' ? 'border-accent/60 bg-accent/10 text-accent' : 'border-loss/60 bg-loss/10 text-loss'
          }`}
        >
          {message.text}
        </p>
      )}

      <Card title="Backup">
        <p className="mb-3 text-sm text-muted">
          Seus dados ficam só neste iPhone. Exporte um backup regularmente.
          <br />
          Último backup:{' '}
          <span className="text-ink">
            {lastBackup ? format(new Date(lastBackup), "dd/MM/yyyy 'às' HH:mm") : 'nunca'}
          </span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" onClick={doExport}>
            <Download size={16} /> Exportar
          </Button>
          <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border border-line bg-surface-2 px-4 font-hud text-sm font-semibold tracking-wider uppercase hover:border-accent">
            <Upload size={16} /> Importar
            <input type="file" accept="application/json,.json" aria-label="Importar backup" className="sr-only" onChange={doImport} />
          </label>
        </div>
      </Card>

      <Card title="Licença">
        <p className="mb-3 text-sm text-muted">
          Dias de licença não são avaliados: não ganham nem perdem pontos e não quebram sequências.{' '}
          <span className="text-gain">
            {leavesThisYear.length} de {MAX_LEAVES_PER_YEAR} dias usados em {year}.
          </span>
        </p>
        <div className="flex gap-2">
          <input
            type="date"
            aria-label="Data da licença"
            value={leaveDate}
            onChange={(e) => e.target.value && setLeaveDate(e.target.value)}
            className="min-h-11 flex-1 border border-line bg-surface-2 px-3 text-ink [color-scheme:dark]"
          />
          <Button variant={isOnLeave ? 'danger' : 'ghost'} onClick={toggleLeave}>
            {isOnLeave ? 'Remover licença' : 'Marcar licença'}
          </Button>
        </div>
        {leavesThisYear.length > 0 && (
          <p className="mt-3 text-xs text-muted">
            {leavesThisYear.map((d) => format(parseISO(d), 'dd/MM', { locale: ptBR })).join(' · ')}
          </p>
        )}
      </Card>

      <p className="text-center font-hud text-xs tracking-[0.2em] text-muted uppercase">
        SF Habits · offline · sem conexões externas
      </p>
    </div>
  )
}
