import { useEffect, useState } from 'react'
import { api } from '../api'
import { shareUrl } from '../lib/shareLink'
import { useT } from '../lib/useT'
import type { Collection, MemberRole, Sharing } from '../types'
import { Modal } from './Modal'
import { CopyIcon, TrashIcon } from './icons'

// Compartir una colección propia: por enlace (cualquiera, con o sin cuenta,
// solo jugar) y con cuentas concretas por email (solo jugar o editar).
export function ShareModal({
  collection,
  onClose,
}: {
  collection: Collection | null
  onClose: () => void
}) {
  const t = useT()
  const [sharing, setSharing] = useState<Sharing | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<'renew' | 'disable' | null>(null)
  const [copied, setCopied] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<MemberRole>('viewer')

  const id = collection?.id ?? null

  useEffect(() => {
    if (id == null) return
    setSharing(null)
    setError('')
    setConfirm(null)
    setCopied(false)
    setEmail('')
    setRole('viewer')
    api.getSharing(id).then(setSharing, (e: Error) => setError(e.message))
  }, [id])

  // Ejecuta una acción que devuelve el nuevo estado de compartir.
  async function run(action: () => Promise<Sharing>): Promise<boolean> {
    setBusy(true)
    setError('')
    try {
      setSharing(await action())
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const url = sharing?.link ? shareUrl(sharing.link.token) : ''

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Sin permiso de portapapeles (o sin HTTPS): que lo copie a mano.
      ;(document.getElementById('share-url') as HTMLInputElement | null)?.select()
    }
  }

  async function sendLink() {
    try {
      await navigator.share({
        title: 'RetoBox',
        text: t('share.sendText', { name: collection?.name ?? '' }),
        url,
      })
    } catch {
      /* cancelado */
    }
  }

  async function submitInvite(e: React.FormEvent) {
    e.preventDefault()
    if (id == null || !email.trim()) return
    const ok = await run(() => api.inviteMember(id, email.trim(), role))
    if (ok) setEmail('')
  }

  return (
    <Modal
      open={collection != null}
      onClose={onClose}
      title={`${t('share.title')}: ${collection?.name ?? ''}`}
    >
      <div className="flex flex-col gap-6">
        {/* Enlace */}
        <section className="flex flex-col gap-3">
          <h3 className="font-bold">🔗 {t('share.linkTitle')}</h3>
          <p className="text-xs text-slate-400">{t('share.linkHint')}</p>
          {sharing && !sharing.link && (
            <button
              disabled={busy}
              onClick={() => id != null && void run(() => api.createShareLink(id))}
              className="btn-primary"
            >
              {t('share.linkCreate')}
            </button>
          )}
          {sharing?.link && (
            <>
              <div className="flex gap-2">
                <input
                  id="share-url"
                  readOnly
                  value={url}
                  onFocus={(e) => e.target.select()}
                  className="input min-w-0 flex-1 !py-2 text-sm"
                />
                <button onClick={() => void copyLink()} className="btn-primary !px-4">
                  <CopyIcon className="h-4 w-4" />
                  {copied ? t('share.copied') : t('share.copy')}
                </button>
              </div>
              {confirm ? (
                <div className="rounded-2xl bg-white/5 p-3 text-sm">
                  <p className="text-slate-300">
                    {confirm === 'renew' ? t('share.renewConfirm') : t('share.disableConfirm')}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button onClick={() => setConfirm(null)} className="btn-ghost flex-1 !py-2">
                      {t('common.cancel')}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        id != null &&
                        void run(() =>
                          confirm === 'renew'
                            ? api.createShareLink(id)
                            : api.deleteShareLink(id),
                        )
                      }
                      className="btn-danger flex-1 !py-2"
                    >
                      {confirm === 'renew' ? t('share.renew') : t('share.disable')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {typeof navigator.share === 'function' && (
                    <button onClick={() => void sendLink()} className="btn-ghost flex-1 !py-2">
                      {t('share.send')}
                    </button>
                  )}
                  <button onClick={() => setConfirm('renew')} className="btn-ghost flex-1 !py-2">
                    {t('share.renew')}
                  </button>
                  <button onClick={() => setConfirm('disable')} className="btn-ghost flex-1 !py-2">
                    {t('share.disable')}
                  </button>
                </div>
              )}
              {sharing.guests > 0 && (
                <p className="text-xs text-slate-500">
                  {t('share.guests', { count: sharing.guests })}
                </p>
              )}
            </>
          )}
        </section>

        {/* Personas con cuenta */}
        <section className="flex flex-col gap-3">
          <h3 className="font-bold">👥 {t('share.peopleTitle')}</h3>
          <p className="text-xs text-slate-400">{t('share.peopleHint')}</p>
          <form onSubmit={submitInvite} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              className="input min-w-0 flex-1 !py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('share.emailPh')}
            />
            <div className="flex gap-2">
              <RoleSelect value={role} onChange={setRole} />
              <button type="submit" disabled={busy || !email.trim()} className="btn-primary !px-4">
                {t('share.invite')}
              </button>
            </div>
          </form>
          {sharing && sharing.members.length === 0 && (
            <p className="text-sm text-slate-500">{t('share.noPeople')}</p>
          )}
          <ul className="flex flex-col gap-2">
            {sharing?.members.map((m) => (
              <li
                key={m.account_id}
                className="flex items-center gap-2 rounded-2xl bg-white/5 px-3 py-2"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{m.name}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {m.email ?? t('share.viaLink')}
                  </span>
                </span>
                <RoleSelect
                  value={m.role}
                  disabled={busy}
                  onChange={(r) =>
                    id != null && void run(() => api.updateMember(id, m.account_id, r))
                  }
                />
                <button
                  disabled={busy}
                  onClick={() =>
                    id != null && void run(() => api.removeMember(id, m.account_id))
                  }
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/15 text-rose-200 hover:bg-rose-500/25"
                  aria-label={`${t('share.remove')} ${m.name}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {error && <p className="text-sm text-rose-300">{error}</p>}

        <button onClick={onClose} className="btn-ghost">
          {t('common.close')}
        </button>
      </div>
    </Modal>
  )
}

function RoleSelect({
  value,
  onChange,
  disabled,
}: {
  value: MemberRole
  onChange: (role: MemberRole) => void
  disabled?: boolean
}) {
  const t = useT()
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as MemberRole)}
      className="input !w-auto !py-2 text-sm"
    >
      <option value="viewer">{t('share.roleViewer')}</option>
      <option value="editor">{t('share.roleEditor')}</option>
    </select>
  )
}
