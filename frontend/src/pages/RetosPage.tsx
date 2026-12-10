import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { Modal } from '../components/Modal'
import { ShareModal } from '../components/ShareModal'
import {
  CollectionIcon,
  CopyIcon,
  EditIcon,
  LeaveIcon,
  PlusIcon,
  ShareIcon,
  TrashIcon,
} from '../components/icons'
import { useT } from '../lib/useT'
import type { Challenge, Collection } from '../types'

export function RetosPage() {
  const {
    challenges,
    collections,
    activeCollectionId,
    account,
    openAuth,
    addChallenge,
    editChallenge,
    removeChallenge,
    copyCollection,
  } = useStore()
  const t = useT()
  const active = collections.find((c) => c.id === activeCollectionId) ?? null
  const access = active?.access ?? 'preset'
  // Las públicas son de solo lectura para todos; las compartidas contigo, salvo
  // que te hayan dejado editar.
  const readOnly = access === 'preset' || access === 'viewer'
  const [sharing, setSharing] = useState<Collection | null>(null)
  const [copying, setCopying] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Challenge | null>(null)
  const [confirmDel, setConfirmDel] = useState<Challenge | null>(null)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  function openNew() {
    if (!account) {
      openAuth()
      return
    }
    setEditing(null)
    setModalOpen(true)
  }
  function openEdit(c: Challenge) {
    setEditing(c)
    setModalOpen(true)
  }

  const used = challenges.filter((c) => c.is_used).length

  async function makeCopy() {
    if (!active) return
    setCopying(true)
    try {
      await copyCollection(active.id)
    } finally {
      setCopying(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold">{t('retos.title')}</h1>
          <p className="text-sm text-slate-400">
            {t('retos.subtitle', { count: challenges.length, used })}
          </p>
        </div>
        <div className="flex gap-2">
          {access === 'owner' && (
            <button
              onClick={() => setSharing(active)}
              className="btn-ghost !px-4"
              aria-label={t('share.button')}
            >
              <ShareIcon className="h-5 w-5" />
              <span className="hidden sm:inline">{t('share.button')}</span>
            </button>
          )}
          {!readOnly && (
            <button onClick={openNew} className="btn-primary !px-4">
              <PlusIcon className="h-5 w-5" />
              {t('common.add')}
            </button>
          )}
        </div>
      </header>

      <CollectionSelector />

      {access === 'preset' && (
        <p className="text-center text-xs text-slate-500">
          {t('col.readOnly')}
          {!account && (
            <>
              {' '}
              <button onClick={openAuth} className="font-semibold text-neon-purple">
                {t('auth.login')}
              </button>
            </>
          )}
        </p>
      )}
      {(access === 'viewer' || access === 'editor') && (
        <p className="text-center text-xs text-slate-500">
          {t(access === 'viewer' ? 'col.viewerReadOnly' : 'col.editorHint', {
            name: active?.owner_name ?? '',
          })}
        </p>
      )}
      {account && access !== 'owner' && active && (
        <button
          onClick={() => void makeCopy()}
          disabled={copying}
          className="mx-auto flex items-center gap-1.5 text-xs font-semibold text-neon-purple disabled:opacity-50"
        >
          <CopyIcon className="h-3.5 w-3.5" />
          {copying ? t('col.copying') : t('col.copy')}
        </button>
      )}

      <ShareModal collection={sharing} onClose={() => setSharing(null)} />

      {challenges.length === 0 && (
        <div className="glass mt-6 rounded-3xl p-8 text-center text-slate-400">
          <span className="mb-2 block text-4xl">📭</span>
          {t('retos.empty')}
        </div>
      )}

      <ul className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false}>
          {challenges.map((c) => (
            <ChallengeCard
              key={c.id}
              c={c}
              expanded={expandedId === c.id}
              onToggle={() =>
                setExpandedId((id) => (id === c.id ? null : c.id))
              }
              readOnly={readOnly}
              onEdit={() => openEdit(c)}
              onDelete={() => setConfirmDel(c)}
            />
          ))}
        </AnimatePresence>
      </ul>

      <ChallengeForm
        open={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
        onSubmit={async (data) => {
          if (editing) await editChallenge(editing.id, data)
          else await addChallenge(data)
          setModalOpen(false)
        }}
      />

      <Modal
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title={t('retos.delTitle')}
      >
        <p className="text-sm text-slate-300">
          {t('retos.delConfirmPre')}
          <span className="font-bold">{confirmDel?.title}</span>
          {t('retos.delConfirmPost')}
        </p>
        <div className="mt-5 flex gap-3">
          <button onClick={() => setConfirmDel(null)} className="btn-ghost flex-1">
            {t('common.cancel')}
          </button>
          <button
            onClick={async () => {
              if (confirmDel) await removeChallenge(confirmDel.id)
              setConfirmDel(null)
            }}
            className="btn-danger flex-1"
          >
            {t('common.delete')}
          </button>
        </div>
      </Modal>
    </div>
  )
}

// Líneas de descripción que se ven con la tarjeta plegada.
const COLLAPSED_LINES = 2

function ChallengeCard({
  c,
  expanded,
  readOnly,
  onToggle,
  onEdit,
  onDelete,
}: {
  c: Challenge
  expanded: boolean
  readOnly: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const t = useT()
  const descRef = useRef<HTMLParagraphElement>(null)
  // Altura completa del texto y de una línea, medidas en px. Se vuelven a
  // medir si cambia el tamaño del texto (Ajustes → Tamaño, escalado del móvil)
  // o el ancho de la tarjeta, para plegar siempre justo entre dos líneas.
  const [size, setSize] = useState<{ full: number; line: number } | null>(null)

  useLayoutEffect(() => {
    const el = descRef.current
    if (!el) return
    const measure = () =>
      setSize({
        full: el.scrollHeight,
        line: parseFloat(getComputedStyle(el).lineHeight) || 20,
      })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [c.description])

  const collapsedMax = size ? size.line * COLLAPSED_LINES : null
  // Solo es desplegable si el texto no cabe ya en la vista plegada.
  const expandable = size != null && collapsedMax != null && size.full > collapsedMax + 1
  const collapsedH = size && collapsedMax != null ? Math.min(size.full, collapsedMax) : undefined
  const faded = expandable && !expanded

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -30 }}
      onClick={() => expandable && onToggle()}
      className={`glass rounded-3xl p-4 transition-colors ${
        c.is_used ? 'opacity-60' : ''
      } ${expandable ? 'cursor-pointer hover:bg-white/[0.07]' : ''}`}
      aria-expanded={expandable ? expanded : undefined}
    >
      {/* El título ocupa todo el ancho y salta de línea si hace falta. */}
      <div className="flex items-start gap-2">
        <h3 className="min-w-0 flex-1 break-words font-bold leading-snug">{c.title}</h3>
        {expandable && (
          <motion.span
            animate={{ rotate: expanded ? 180 : 0 }}
            className="mt-0.5 shrink-0 text-slate-400"
            aria-hidden
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        )}
      </div>

      {c.description && (
        <motion.div
          initial={false}
          animate={{ height: expanded ? (size?.full ?? 'auto') : (collapsedH ?? 'auto') }}
          transition={{ duration: 0.28, ease: 'easeInOut' }}
          className={`mt-1 overflow-hidden ${
            faded ? '[mask-image:linear-gradient(to_bottom,black_55%,transparent)]' : ''
          }`}
        >
          <p
            ref={descRef}
            className="whitespace-pre-wrap break-words text-sm leading-5 text-slate-400"
          >
            {c.description}
          </p>
        </motion.div>
      )}

      {/* Etiquetas y, si puedes editar, los botones, en la misma fila. */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-neon-purple/20 px-3 py-1 text-xs font-bold text-neon-purple">
          👥 {c.required_users}
          {c.involved_users != null && (
            <span className="text-neon-purple/70"> / {c.involved_users}</span>
          )}
        </span>
        {c.repeatable && (
          <span className="rounded-full bg-neon-purple/20 px-2.5 py-1 text-[0.6875rem] font-semibold text-neon-purple">
            🔁 {t('retos.repeatable')}
          </span>
        )}
        {c.is_used && !c.repeatable && (
          <span className="rounded-full bg-rose-500/20 px-2.5 py-1 text-[0.6875rem] font-semibold text-rose-200">
            {t('retos.used')}
          </span>
        )}
        {!readOnly && (
          <div className="ml-auto flex gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              className="grid h-9 w-9 place-items-center rounded-xl bg-white/5 text-slate-300 hover:bg-white/10"
              aria-label={`${t('common.edit')} ${c.title}`}
            >
              <EditIcon className="h-4 w-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete()
              }}
              className="grid h-9 w-9 place-items-center rounded-xl bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
              aria-label={`${t('common.delete')} ${c.title}`}
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </motion.li>
  )
}

// Desplegable de colecciones: cambia la activa y permite crear/renombrar/borrar.
function CollectionSelector() {
  const {
    collections,
    activeCollectionId,
    addCollection,
    editCollection,
    removeCollection,
    leaveCollection,
    account,
    openAuth,
  } = useStore()
  const t = useT()
  const [open, setOpen] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState<Collection | null>(null)
  const [form, setForm] = useState<
    null | { mode: 'new' | 'rename'; id?: number; name: string }
  >(null)
  const [confirmDel, setConfirmDel] = useState<Collection | null>(null)
  const [saving, setSaving] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const active = collections.find((c) => c.id === activeCollectionId) ?? null
  const presets = collections.filter((c) => c.access === 'preset')
  const mine = collections.filter((c) => c.access === 'owner')
  const shared = collections.filter(
    (c) => c.access === 'viewer' || c.access === 'editor',
  )

  function openNewCollection() {
    setOpen(false)
    if (!account) {
      openAuth()
      return
    }
    setForm({ mode: 'new', name: '' })
  }

  // Cerrar el menú al hacer clic fuera.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  async function submitForm(e: React.FormEvent) {
    e.preventDefault()
    if (!form || !form.name.trim()) return
    setSaving(true)
    try {
      if (form.mode === 'new') await addCollection({ name: form.name.trim() })
      else if (form.id != null)
        await editCollection(form.id, { name: form.name.trim() })
      setForm(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="glass flex w-full items-center justify-between gap-2 rounded-2xl px-4 py-2.5"
        aria-expanded={open}
      >
        <span className="flex min-w-0 items-center gap-2">
          <CollectionIcon className="h-5 w-5 shrink-0 text-neon-purple" />
          <span className="min-w-0">
            <span className="block text-[0.625rem] uppercase tracking-widest text-slate-500">
              {t('col.label')}
            </span>
            <span className="block truncate font-semibold">
              {active?.name ?? '—'}
            </span>
          </span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} aria-hidden>
          <ChevronDown className="h-4 w-4 text-slate-400" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="glass-strong absolute z-30 mt-2 w-full rounded-2xl p-2 shadow-glow"
          >
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
              <li className="px-3 pt-1 text-[0.625rem] uppercase tracking-widest text-slate-500">
                {t('col.public')}
              </li>
              {presets.map((c) => (
                <li key={c.id}>
                  <CollectionItem c={c} onSelect={() => setOpen(false)} />
                </li>
              ))}
              {account && (
                <li className="px-3 pt-2 text-[0.625rem] uppercase tracking-widest text-slate-500">
                  {t('col.mine')}
                </li>
              )}
              {mine.map((c) => (
                <li key={c.id} className="flex items-center gap-1">
                  <CollectionItem c={c} onSelect={() => setOpen(false)} />
                  <button
                    onClick={() => setForm({ mode: 'rename', id: c.id, name: c.name })}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-300 hover:bg-white/10"
                    aria-label={`${t('common.rename')} ${c.name}`}
                  >
                    <EditIcon className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setConfirmDel(c)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-rose-200 hover:bg-rose-500/20"
                    aria-label={`${t('common.delete')} ${c.name}`}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </li>
              ))}
              {shared.length > 0 && (
                <li className="px-3 pt-2 text-[0.625rem] uppercase tracking-widest text-slate-500">
                  {t('col.shared')}
                </li>
              )}
              {shared.map((c) => (
                <li key={c.id} className="flex items-center gap-1">
                  <CollectionItem c={c} onSelect={() => setOpen(false)} />
                  <button
                    onClick={() => setConfirmLeave(c)}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-300 hover:bg-white/10"
                    aria-label={`${t('col.leave')}: ${c.name}`}
                    title={t('col.leave')}
                  >
                    <LeaveIcon className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <button
              onClick={openNewCollection}
              className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-neon-purple hover:bg-white/10"
            >
              <PlusIcon className="h-4 w-4" />
              {account ? t('col.new') : t('col.loginToCreate')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Crear / renombrar colección */}
      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.mode === 'rename' ? t('col.rename') : t('col.new')}
      >
        <form onSubmit={submitForm} className="flex flex-col gap-4">
          <input
            className="input"
            value={form?.name ?? ''}
            onChange={(e) =>
              setForm((f) => (f ? { ...f, name: e.target.value } : f))
            }
            placeholder={t('col.namePh')}
            autoFocus
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setForm(null)}
              className="btn-ghost flex-1"
            >
              {t('common.cancel')}
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving
                ? t('common.saving')
                : form?.mode === 'rename'
                  ? t('common.save')
                  : t('common.create')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quitar de mi lista una colección compartida */}
      <Modal
        open={!!confirmLeave}
        onClose={() => setConfirmLeave(null)}
        title={t('col.leave')}
      >
        <p className="text-sm text-slate-300">
          {t('col.leaveConfirm', { name: confirmLeave?.name ?? '' })}
        </p>
        <div className="mt-5 flex gap-3">
          <button onClick={() => setConfirmLeave(null)} className="btn-ghost flex-1">
            {t('common.cancel')}
          </button>
          <button
            onClick={async () => {
              if (confirmLeave) await leaveCollection(confirmLeave.id)
              setConfirmLeave(null)
            }}
            className="btn-danger flex-1"
          >
            {t('col.leave')}
          </button>
        </div>
      </Modal>

      {/* Confirmar borrado de colección */}
      <Modal
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title={t('col.delTitle')}
      >
        <p className="text-sm text-slate-300">
          {t('col.delConfirmPre')}
          <span className="font-bold">{confirmDel?.name}</span>
          {t('col.delConfirmPost')}
        </p>
        <div className="mt-5 flex gap-3">
          <button onClick={() => setConfirmDel(null)} className="btn-ghost flex-1">
            {t('common.cancel')}
          </button>
          <button
            onClick={async () => {
              if (confirmDel) await removeCollection(confirmDel.id)
              setConfirmDel(null)
            }}
            className="btn-danger flex-1"
          >
            {t('common.delete')}
          </button>
        </div>
      </Modal>
    </div>
  )
}

// Entrada del desplegable: selecciona la colección como activa.
function CollectionItem({ c, onSelect }: { c: Collection; onSelect: () => void }) {
  const { activeCollectionId, setActiveCollection } = useStore()
  const t = useT()
  return (
    <button
      onClick={() => {
        void setActiveCollection(c.id)
        onSelect()
      }}
      className={`min-w-0 w-full flex-1 truncate rounded-xl px-3 py-2 text-left text-sm font-medium ${
        c.id === activeCollectionId
          ? 'bg-neon-gradient text-white'
          : 'text-slate-200 hover:bg-white/10'
      }`}
    >
      {c.name}
      {(c.access === 'viewer' || c.access === 'editor') && c.owner_name && (
        <span className="ml-1.5 text-xs font-normal opacity-70">
          {t('col.by', { name: c.owner_name })}
        </span>
      )}
    </button>
  )
}

function ChevronDown({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

function ChallengeForm({
  open,
  editing,
  onClose,
  onSubmit,
}: {
  open: boolean
  editing: Challenge | null
  onClose: () => void
  onSubmit: (data: {
    title: string
    description: string
    required_users: number
    involved_users: number | null
    repeatable: boolean
  }) => Promise<void>
}) {
  const t = useT()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [players, setPlayers] = useState(1)
  // Campo opcional: se guarda como texto para poder dejarlo vacío.
  const [involved, setInvolved] = useState('')
  const [repeatable, setRepeatable] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Inicializa los campos cada vez que se abre el formulario
  useEffect(() => {
    if (open) {
      setTitle(editing?.title ?? '')
      setDescription(editing?.description ?? '')
      setPlayers(editing?.required_users ?? 1)
      setInvolved(
        editing?.involved_users != null ? String(editing.involved_users) : '',
      )
      setRepeatable(editing?.repeatable ?? false)
      setError('')
    }
  }, [open, editing])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      setError(t('retos.form.errTitle'))
      return
    }
    if (players < 1) {
      setError(t('retos.form.errPerformers'))
      return
    }
    const involvedTrimmed = involved.trim()
    const involvedValue = involvedTrimmed === '' ? null : parseInt(involvedTrimmed, 10)
    if (involvedValue != null && (Number.isNaN(involvedValue) || involvedValue < players)) {
      setError(t('retos.form.errInvolved'))
      return
    }
    setSaving(true)
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        required_users: players,
        involved_users: involvedValue,
        repeatable,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('retos.form.errSave'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? t('retos.edit') : t('retos.new')}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-300">
            {t('retos.form.title')}
          </label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('retos.form.titlePh')}
            autoFocus
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-300">
            {t('retos.form.description')}
          </label>
          <textarea
            className="input min-h-[11.25rem] resize-y"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('retos.form.descriptionPh')}
          />
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              {t('retos.form.performers')}
            </label>
            <input
              type="number"
              min={1}
              className="input"
              value={players}
              onChange={(e) =>
                setPlayers(Math.max(1, parseInt(e.target.value || '1', 10)))
              }
            />
          </div>
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              {t('retos.form.involved')}
            </label>
            <input
              type="number"
              min={players}
              className="input"
              value={involved}
              onChange={(e) => setInvolved(e.target.value)}
              placeholder={t('retos.form.optional')}
            />
          </div>
        </div>
        <p className="-mt-2 text-xs text-slate-500">{t('retos.form.note')}</p>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-3">
          <span className="flex flex-col">
            <span className="text-sm font-medium text-slate-200">
              🔁 {t('retos.repeatable')}
            </span>
            <span className="text-xs text-slate-500">
              {t('retos.form.repeatableHint')}
            </span>
          </span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-neon-purple"
            checked={repeatable}
            onChange={(e) => setRepeatable(e.target.checked)}
          />
        </label>
        {error && <p className="text-sm text-rose-300">{error}</p>}
        <div className="mt-1 flex gap-3">
          <button type="button" onClick={onClose} className="btn-ghost flex-1">
            {t('common.cancel')}
          </button>
          <button type="submit" disabled={saving} className="btn-primary flex-1">
            {saving ? t('common.saving') : editing ? t('common.save') : t('common.create')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
