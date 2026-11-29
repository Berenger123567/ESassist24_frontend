import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { createIdempotencyKey } from '../lib/api/client'
import { ApiError } from '../lib/api/client'
import {
  listCommissionRules,
  upsertCommissionRule,
  type CommissionRuleInput,
} from '../features/admin/payments-admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber } from '../features/admin/admin-format'

function mutationError(cause: unknown): string {
  if (cause instanceof ApiError) return cause.message
  if (cause instanceof Error) return cause.message
  return 'L’enregistrement de la règle a été refusé.'
}

function toIso(value: string): string | null {
  if (!value) return null
  const parsed = new Date(value)
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null
}

export function CommissionRulesPage() {
  const [rateBps, setRateBps] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey())
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const rules = useAsyncData(() => listCommissionRules(), [])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setMessage(null)
    setProblem(null)

    const rate = Number(rateBps)
    const effectiveIso = toIso(effectiveFrom)
    if (!Number.isFinite(rate) || rate < 0) {
      setProblem('Saisissez un taux en points de base, supérieur ou égal à zéro.')
      return
    }
    if (!effectiveIso) {
      setProblem('Saisissez une date de prise d’effet valide.')
      return
    }

    const input: CommissionRuleInput = { rateBps: rate, effectiveFrom: effectiveIso }
    setSaving(true)
    try {
      const saved = await upsertCommissionRule(input, idempotencyKey)
      setMessage(`Règle enregistrée à ${formatNumber(saved.rateBps)} pb, effective le ${formatDate(saved.effectiveFrom, true)}.`)
      setIdempotencyKey(createIdempotencyKey())
      setRateBps('')
      setEffectiveFrom('')
      rules.reload()
    } catch (cause) {
      setProblem(mutationError(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Administration · paiements</p>
          <h1>Règles de commission</h1>
          <p className="page-head__lead">
            Taux de commission et dates de prise d’effet. La sauvegarde est idempotente : une même
            clé ne crée pas de règle en double.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/commission-rules
          <br />
          PUT /api/v1/admin/commission-rules
        </div>
      </div>

      <div className="form-alert form-alert--info ac-section-alert" role="status">
        <AlertCircle size={17} aria-hidden="true" />
        <div>Seules les règles sont modifiées. Aucun solde n’est ajusté depuis cette page.</div>
      </div>

      <section className="panel ac-section" aria-labelledby="commission-form">
        <div className="panel__head">
          <h2 id="commission-form">Créer ou remplacer une règle</h2>
          <span className="panel__ref">Clé d’idempotence&nbsp;: <code>{idempotencyKey}</code></span>
        </div>
        <div className="panel__body">
          <form className="admin-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
            <label className="field">
              <span>Taux (points de base)</span>
              <input
                type="number"
                min={0}
                step={1}
                value={rateBps}
                onChange={(event) => setRateBps(event.target.value)}
                placeholder="Points de base définis par le contrat"
              />
            </label>
            <label className="field">
              <span>Prise d’effet</span>
              <input type="datetime-local" value={effectiveFrom} onChange={(event) => setEffectiveFrom(event.target.value)} />
            </label>
            <button className="btn btn--primary" type="submit" disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer la règle'}
            </button>
          </form>
          {problem ? (
            <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div>
          ) : null}
          {message ? (
            <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div>
          ) : null}
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="commission-list">
        <div className="panel__head">
          <h2 id="commission-list">Règles enregistrées</h2>
          <button className="btn btn--outline ac-button--compact" type="button" onClick={rules.reload}>
            <RefreshCw size={13} aria-hidden="true" />
            Actualiser
          </button>
        </div>
        <div className="panel__body ac-table-wrap">
          {rules.error ? (
            <p className="vf-empty">{rules.error}</p>
          ) : rules.loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : (rules.data?.data ?? []).length === 0 ? (
            <p className="vf-empty">Aucune règle de commission enregistrée.</p>
          ) : (
            <table className="vf-table">
              <thead>
                <tr>
                  <th>Identifiant</th>
                  <th>Taux</th>
                  <th>Prise d’effet</th>
                  <th>Créée le</th>
                </tr>
              </thead>
              <tbody>
                {(rules.data?.data ?? []).map((rule) => (
                  <tr key={rule.id}>
                    <td className="ac-mono">{rule.id}</td>
                    <td className="ac-mono">{formatNumber(rule.rateBps)} pb</td>
                    <td className="vf-date">{formatDate(rule.effectiveFrom, true)}</td>
                    <td className="vf-date">{formatDate(rule.createdAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  )
}
