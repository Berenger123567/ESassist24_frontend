import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Copy,
  MailCheck,
  Plus,
  RefreshCw,
  UserCog,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  createAdminInvitation,
  listAdminInvitations,
  type AdminInvitation,
  type CreatedAdminInvitation,
  type InvitationRole,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate } from '../features/admin/admin-format'

function statusMeta(status: string): { label: string; tone: string } {
  const map: Record<string, { label: string; tone: string }> = {
    PENDING: { label: 'En attente', tone: 'pending' },
    ACCEPTED: { label: 'Acceptée', tone: 'accepted' },
    EXPIRED: { label: 'Expirée', tone: 'expired' },
    REVOKED: { label: 'Révoquée', tone: 'revoked' },
  }
  return map[status] ?? { label: status, tone: 'pending' }
}

function normalizePhone(raw: string): string {
  const compact = raw.replace(/[\s.\-()]/g, '')
  if (compact.startsWith('00229')) return `+229${compact.slice(5)}`
  if (/^01\d{8}$/.test(compact)) return `+229${compact}`
  return compact
}

export function InvitationsPage() {
  const { data, loading, error, reload } = useAsyncData(() => listAdminInvitations(), [])
  const invitations: AdminInvitation[] = data ?? []
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<InvitationRole>('EVALUATOR')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const [created, setCreated] = useState<CreatedAdminInvitation | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setCreateError(null)
    setCreated(null)

    const normalized = normalizePhone(phone)
    if (!/^\+229\d{10}$/.test(normalized)) {
      setCreateError('Numéro béninois invalide. Exemple : +229 01 97 00 00 00.')
      return
    }

    setCreating(true)
    try {
      const result = await createAdminInvitation({ phone: normalized, role })
      setCreated(result)
      setPhone('')
      reload()
    } catch (cause) {
      setCreateError(cause instanceof Error ? cause.message : 'L’invitation n’a pas pu être créée.')
    } finally {
      setCreating(false)
    }
  }

  async function handleCopy(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Organisation</p>
          <h1>Invitations</h1>
          <p className="page-head__lead">
            Création d’un accès ADMIN ou EVALUATOR. Le lien est à usage unique et affiché une seule
            fois ; aucun compte n’est créé avant activation.
          </p>
        </div>
        <div className="page-head__meta">
          POST /api/v1/admin/invitations
          <br />
          GET /api/v1/admin/invitations
        </div>
      </div>

      <section className="panel ac-section" aria-labelledby="inv-create">
        <div className="panel__head">
          <h2 id="inv-create">
            <Plus size={15} aria-hidden="true" />
            Nouvelle invitation
          </h2>
        </div>
        <div className="panel__body">
          {createError ? (
            <div className="form-alert form-alert--error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              {createError}
            </div>
          ) : null}

          {created ? (
            <div className="form-alert form-alert--success" role="status">
              <CheckCircle2 size={17} aria-hidden="true" />
              <div>
                <strong>Invitation créée pour {created.phone}</strong>
                <p className="ac-subblock">Lien à transmettre une seule fois. Expire le {formatDate(created.expiresAt, true)}.</p>
                <div className="ac-copy-row">
                  <code>{created.inviteUrl}</code>
                  <button
                    className="btn btn--outline ac-button--compact"
                    type="button"
                    onClick={() => void handleCopy(created.inviteUrl)}
                  >
                    <Copy size={13} aria-hidden="true" />
                    {copied ? 'Copié' : 'Copier'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          <form className="admin-form" onSubmit={handleCreate} noValidate>
            <div className="field-row">
              <div className="field">
                <label htmlFor="inv-phone">Téléphone</label>
                <input
                  id="inv-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="+229 01 97 00 00 00"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="inv-role">Rôle</label>
                <select id="inv-role" value={role} onChange={(event) => setRole(event.target.value as InvitationRole)}>
                  <option value="EVALUATOR">Évaluateur</option>
                  <option value="ADMIN">Administrateur</option>
                </select>
              </div>
            </div>
            <div>
              <button className="btn btn--primary" type="submit" disabled={creating}>
                <MailCheck size={17} aria-hidden="true" />
                {creating ? 'Création…' : 'Créer l’invitation'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="panel ac-section" aria-labelledby="inv-list">
        <div className="panel__head">
          <h2 id="inv-list">
            <UserCog size={15} aria-hidden="true" />
            Invitations existantes
          </h2>
          <span className="panel__ref">{invitations.length} enregistrement(s)</span>
        </div>
        <div className="panel__body ac-table-wrap">
          {error ? (
            <p className="vf-empty">{error}</p>
          ) : loading ? (
            <p className="vf-empty">Chargement…</p>
          ) : invitations.length === 0 ? (
            <p className="vf-empty">Aucune invitation pour le moment.</p>
          ) : (
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Téléphone</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Expire le</th>
                  <th>Créée le</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {invitations.map((invitation) => {
                  const meta = statusMeta(invitation.status)
                  const Icon = invitation.status === 'ACCEPTED'
                    ? CheckCircle2
                    : invitation.status === 'EXPIRED' || invitation.status === 'REVOKED'
                      ? XCircle
                      : Clock3
                  return (
                    <tr key={invitation.id}>
                      <td className="inv-phone">{invitation.phone}</td>
                      <td><span className="inv-role">{invitation.role}</span></td>
                      <td>
                        <span className={`inv-status inv-status--${meta.tone}`}>
                          <Icon size={12} aria-hidden="true" />
                          {meta.label}
                        </span>
                      </td>
                      <td className="inv-date">{formatDate(invitation.expiresAt, true)}</td>
                      <td className="inv-date">{formatDate(invitation.createdAt, true)}</td>
                      <td><button className="btn btn--outline ac-button--compact" type="button" onClick={reload}>
                        <RefreshCw size={12} aria-hidden="true" />
                      </button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  )
}
