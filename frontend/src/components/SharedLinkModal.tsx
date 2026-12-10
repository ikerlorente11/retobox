import { useStore } from '../store'
import { useT } from '../lib/useT'
import type { Tab } from './TabBar'
import { Modal } from './Modal'

// Aviso tras abrir un enlace de colección compartida: ya está en tu lista y es
// la activa (o el enlace no vale).
export function SharedLinkModal({ goTo }: { goTo: (tab: Tab) => void }) {
  const { sharedLink, clearSharedLink, account } = useStore()
  const t = useT()

  function close(tab?: Tab) {
    clearSharedLink()
    if (tab) goTo(tab)
  }

  const error = sharedLink && 'error' in sharedLink ? sharedLink.error : null
  const collection = sharedLink && 'collection' in sharedLink ? sharedLink.collection : null

  return (
    <Modal
      open={sharedLink != null}
      onClose={() => close()}
      title={error ? t('link.errorTitle') : t('link.joinedTitle')}
    >
      {error ? (
        <>
          <p className="text-sm text-slate-300">{error}</p>
          <button onClick={() => close()} className="btn-primary mt-5 w-full">
            {t('common.close')}
          </button>
        </>
      ) : (
        collection && (
          <>
            <p className="text-sm text-slate-300">
              {t('link.joined', {
                name: collection.name,
                owner: collection.owner_name ?? '',
              })}
            </p>
            {!account && (
              <p className="mt-2 text-xs text-slate-500">{t('link.joinedGuest')}</p>
            )}
            <div className="mt-5 flex gap-3">
              <button onClick={() => close('retos')} className="btn-ghost flex-1">
                {t('link.seeRetos')}
              </button>
              <button onClick={() => close('sorteo')} className="btn-primary flex-1">
                {t('link.play')}
              </button>
            </div>
          </>
        )
      )}
    </Modal>
  )
}
