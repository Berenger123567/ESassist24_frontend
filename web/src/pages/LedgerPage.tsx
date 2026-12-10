import { ArrowLeft, Info, RotateCw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataError } from '../components/DataError'
import { Spinner } from '../components/Spinner'
import {
  errorMessage,
  formatAmount,
  formatDateTime,
  formatOptionalText,
  ledgerEntryReasonLabel,
  ledgerEntryTypeLabel,
  ledgerEntryTypeTone,
  ledgerOwnerTypeLabel,
} from '../features/payments/labels'
import { getMyLedgerAccounts, getMyLedgerEntries } from '../features/payments/payments-api'
import type { LedgerAccount, LedgerEntry } from '../features/payments/payments-api'

const PAGE_SIZE = 20

export function LedgerPage() {
  const [accounts, setAccounts] = useState<LedgerAccount[]>([])
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    void Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true)
          setError(null)
          setMoreError(null)
        }
        return Promise.all([getMyLedgerAccounts(), getMyLedgerEntries({ limit: PAGE_SIZE })])
      })
      .then(([accountData, entryPage]) => {
        if (!active) return
        setAccounts(accountData)
        setEntries(entryPage.data ?? [])
        setNextCursor(entryPage.nextCursor ?? null)
      })
      .catch((cause: unknown) => {
        if (!active) return
        setAccounts([])
        setEntries([])
        setError(errorMessage(cause, 'Le grand livre n’a pas pu être chargé.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  async function loadMore() {
    if (!nextCursor || loadingMore) return
    setLoadingMore(true)
    setMoreError(null)
    try {
      const page = await getMyLedgerEntries({ cursor: nextCursor, limit: PAGE_SIZE })
      setEntries((current) => {
        const known = new Set(current.map((entry) => entry.id))
        const fresh = (page.data ?? []).filter((entry) => !known.has(entry.id))
        return [...current, ...fresh]
      })
      setNextCursor(page.nextCursor ?? null)
    } catch (cause) {
      setMoreError(errorMessage(cause, 'La page suivante n’a pas pu être chargée.'))
    } finally {
      setLoadingMore(false)
    }
  }

  function currencyFor(accountId: string): string {
    return accounts.find((account) => account.id === accountId)?.currency ?? 'FCFA'
  }

  const sortedEntries = [...entries].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  )
  const latestByAccount = new Map<string, LedgerEntry>()
  for (const entry of entries) {
    const known = latestByAccount.get(entry.accountId)
    if (!known || entry.createdAt.localeCompare(known.createdAt) > 0) {
      latestByAccount.set(entry.accountId, entry)
    }
  }

  return (
    <div className="pay-page">
      <div className="pay-head">
        <div>
          <Link className="btn btn--quiet btn--sm" to="/app">
            <ArrowLeft size={16} aria-hidden="true" />
            Retour
          </Link>
          <p className="pay-eyebrow">Espace professionnel · Étape 8</p>
          <h1 className="pay-title">Grand livre</h1>
          <p className="pay-lead">
            Comptes, soldes et mouvements enregistrés par l’API, sans recalcul côté interface.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--outline btn--sm pay-refresh"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={loading}
        >
          {loading ? <Spinner /> : <RotateCw size={15} aria-hidden="true" />}
          {loading ? 'Actualisation…' : 'Actualiser'}
        </button>
      </div>

      <div className="pay-notice" role="status">
        <Info size={18} aria-hidden="true" />
        <span>
          Grand livre en ajout seul : les écritures sont conservées et ne sont pas modifiées. Le
          solde affiché correspond à la dernière écriture renvoyée par l’API.
        </span>
      </div>

      {error ? <DataError message={error} onRetry={() => setReloadKey((key) => key + 1)} retrying={loading} /> : null}

      {loading ? (
        <>
          <div className="dossier-card skeleton" style={{ height: 180 }} />
          <div className="dossier-card skeleton" style={{ height: 320 }} />
        </>
      ) : (
        <>
          <section className="pay-card" aria-labelledby="ledger-accounts-title">
            <h2 id="ledger-accounts-title">Comptes et soldes</h2>
            {accounts.length === 0 ? (
              <p className="pay-empty">Aucun compte disponible pour le moment.</p>
            ) : (
              <ul className="pay-accounts">
                {accounts.map((account) => {
                  const latest = latestByAccount.get(account.id)
                  return (
                    <li key={account.id} className="pay-account">
                      <div className="pay-account__head">
                        <span className="pay-account__owner">
                          {ledgerOwnerTypeLabel(account.ownerType)}
                        </span>
                        <span className="pay-account__id">{account.id.slice(0, 8)}</span>
                      </div>
                      <span className="pay-account__balance">
                        {latest
                          ? formatAmount(latest.balanceCents, account.currency)
                          : 'Solde indisponible'}
                      </span>
                      <span className="pay-account__id">
                        Devise : {account.currency} · créé le {formatDateTime(account.createdAt)}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="pay-card" aria-labelledby="ledger-entries-title">
            <h2 id="ledger-entries-title">Mouvements enregistrés</h2>
            {sortedEntries.length === 0 ? (
              <p className="pay-empty">Aucune écriture disponible pour le moment.</p>
            ) : (
              <ul className="pay-ledger-list">
                {sortedEntries.map((entry) => (
                  <li
                    key={entry.id}
                    className={`pay-ledger-entry pay-ledger-entry--${entry.entryType.toLowerCase()}`}
                  >
                    <div className="pay-ledger-entry__head">
                      <p className="pay-ledger-entry__reason">
                        {ledgerEntryReasonLabel(entry.reason)}
                      </p>
                      <span
                        className={`pay-badge pay-badge--${ledgerEntryTypeTone(entry.entryType)}`}
                      >
                        {ledgerEntryTypeLabel(entry.entryType)}
                      </span>
                    </div>
                    <div className="pay-ledger-entry__meta">
                      <span>
                        Montant : {formatAmount(entry.amountCents, currencyFor(entry.accountId))}
                      </span>
                      <span>
                        Solde après :{' '}
                        {formatAmount(entry.balanceCents, currencyFor(entry.accountId))}
                      </span>
                      <span>Référence : {formatOptionalText(entry.reference)}</span>
                      <span>Date : {formatDateTime(entry.createdAt)}</span>
                      {entry.reversalOfId ? (
                        <span>Annule l’écriture {entry.reversalOfId.slice(0, 8)}</span>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {moreError ? (
              <p className="pay-inline-error" role="alert">
                {moreError}
              </p>
            ) : null}

            <div className="pay-more">
              {nextCursor ? (
                <button
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={loadMore}
                  disabled={loadingMore}
                >
                  {loadingMore ? <Spinner /> : null}
                  {loadingMore ? 'Chargement…' : 'Charger plus'}
                </button>
              ) : (
                <span className="pay-lead">Toutes les écritures chargées.</span>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
