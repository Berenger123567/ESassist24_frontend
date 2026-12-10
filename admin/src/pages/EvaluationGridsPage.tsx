import { AlertCircle, CheckCircle2, ClipboardCheck, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  createEvaluationGrid,
  deactivateEvaluationGrid,
  getEvaluationGrid,
  listEvaluationGrids,
  replaceEvaluationCriteria,
  updateEvaluationGrid,
  type EvaluationCriterionDraft,
} from '../features/admin/admin-api'
import { useAsyncData } from '../features/admin/admin-hook'
import { formatDate, formatNumber } from '../features/admin/admin-format'

interface CriterionDraft {
  code: string
  label: string
  description: string
  weight: number
  sortOrder: number
  active: boolean
}

function emptyCriterion(index: number): CriterionDraft {
  return {
    code: `CRITERE_${index + 1}`,
    label: '',
    description: '',
    weight: 10,
    sortOrder: index,
    active: true,
  }
}

export function EvaluationGridsPage() {
  const grids = useAsyncData(() => listEvaluationGrids(), [])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [newCode, setNewCode] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newPassScore, setNewPassScore] = useState(70)
  const [newActive, setNewActive] = useState(true)
  const [gridLabel, setGridLabel] = useState('')
  const [gridDescription, setGridDescription] = useState('')
  const [gridPassScore, setGridPassScore] = useState(70)
  const [gridActive, setGridActive] = useState(true)
  const [criteria, setCriteria] = useState<CriterionDraft[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const detail = useAsyncData(
    () =>
      selectedId
        ? getEvaluationGrid(selectedId)
        : Promise.reject(new Error('Aucune grille sélectionnée.')),
    [selectedId],
  )
  const selectedGrid = detail.data?.id === selectedId ? detail.data : null

  useEffect(() => {
    if (!selectedGrid) return
    let active = true
    void Promise.resolve().then(() => {
      if (!active) return
      setGridLabel(selectedGrid.label)
      setGridDescription(selectedGrid.description ?? '')
      setGridPassScore(selectedGrid.passScore)
      setGridActive(selectedGrid.active)
      setCriteria(
        (selectedGrid.criteria ?? []).map((criterion) => ({
          code: criterion.code,
          label: criterion.label,
          description: criterion.description ?? '',
          weight: criterion.weight,
          sortOrder: criterion.sortOrder,
          active: criterion.active,
        })),
      )
    })
    return () => {
      active = false
    }
  }, [selectedGrid])

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setProblem(null)
    setMessage(null)
    setSaving(true)
    try {
      const created = await createEvaluationGrid({
        code: newCode.trim(),
        label: newLabel.trim(),
        description: newDescription.trim() || undefined,
        passScore: newPassScore,
        active: newActive,
      })
      setSelectedId(created.id)
      setNewCode('')
      setNewLabel('')
      setNewDescription('')
      grids.reload()
      setMessage(`Grille ${created.code} créée.`)
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'La création a été refusée.')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(event: FormEvent) {
    event.preventDefault()
    if (!selectedGrid) return
    setProblem(null)
    setMessage(null)
    setSaving(true)
    try {
      await updateEvaluationGrid(selectedGrid.id, {
        label: gridLabel.trim(),
        description: gridDescription.trim() || undefined,
        passScore: gridPassScore,
        active: gridActive,
      })
      detail.reload()
      grids.reload()
      setMessage('Métadonnées enregistrées.')
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'La mise à jour a été refusée.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCriteriaSave() {
    if (!selectedGrid) return
    setProblem(null)
    setMessage(null)
    setSaving(true)
    try {
      const payload: EvaluationCriterionDraft[] = criteria.map((criterion) => ({
        code: criterion.code.trim(),
        label: criterion.label.trim(),
        description: criterion.description.trim() || undefined,
        weight: criterion.weight,
        sortOrder: criterion.sortOrder,
        active: criterion.active,
      }))
      await replaceEvaluationCriteria(selectedGrid.id, payload)
      detail.reload()
      setMessage('Critères remplacés.')
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'Les critères n’ont pas pu être enregistrés.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeactivate() {
    if (!selectedGrid) return
    setProblem(null)
    setMessage(null)
    setSaving(true)
    try {
      await deactivateEvaluationGrid(selectedGrid.id)
      grids.reload()
      detail.reload()
      setMessage('Grille désactivée.')
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : 'La désactivation a été refusée.')
    } finally {
      setSaving(false)
    }
  }

  function updateCriterion(index: number, patch: Partial<CriterionDraft>) {
    setCriteria((previous) =>
      previous.map((criterion, position) => (position === index ? { ...criterion, ...patch } : criterion)),
    )
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="page-head__kicker">Évaluations</p>
          <h1>Grilles d’évaluation</h1>
          <p className="page-head__lead">
            Création, mise à jour, critères pondérés et désactivation des grilles utilisées par les
            évaluateurs.
          </p>
        </div>
        <div className="page-head__meta">
          GET /api/v1/admin/evaluation-grids
          <br />
          PUT /api/v1/admin/evaluation-grids/&#123;id&#125;/criteria
        </div>
      </div>

      {message ? <div className="form-alert form-alert--success" role="status"><CheckCircle2 size={17} aria-hidden="true" />{message}</div> : null}
      {problem ? <div className="form-alert form-alert--error" role="alert"><AlertCircle size={17} aria-hidden="true" />{problem}</div> : null}

      <div className="ac-split">
        <section className="panel" aria-labelledby="grid-create">
          <div className="panel__head">
            <h2 id="grid-create"><Plus size={15} aria-hidden="true" />Nouvelle grille</h2>
          </div>
          <div className="panel__body">
            <form className="admin-form" onSubmit={(event) => void handleCreate(event)} noValidate>
              <label className="field">
                <span>Code</span>
                <input value={newCode} onChange={(event) => setNewCode(event.target.value)} placeholder="ELEC-BATIMENT-V1" required />
              </label>
              <label className="field">
                <span>Libellé</span>
                <input value={newLabel} onChange={(event) => setNewLabel(event.target.value)} placeholder="Grille électricité bâtiment" required />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea className="ac-textarea" rows={3} value={newDescription} onChange={(event) => setNewDescription(event.target.value)} />
              </label>
              <label className="field">
                <span>Score de réussite</span>
                <input type="number" min={1} max={100} value={newPassScore} onChange={(event) => setNewPassScore(Number(event.target.value))} />
              </label>
              <label className="ac-check">
                <input type="checkbox" checked={newActive} onChange={(event) => setNewActive(event.target.checked)} />
                Grille active
              </label>
              <button className="btn btn--primary" type="submit" disabled={saving}>Créer la grille</button>
            </form>
          </div>
        </section>

        <section className="panel" aria-labelledby="grid-list">
          <div className="panel__head">
            <h2 id="grid-list"><ClipboardCheck size={15} aria-hidden="true" />Grilles</h2>
            <button className="btn btn--outline ac-button--compact" type="button" onClick={grids.reload} aria-label="Rafraîchir les grilles">
              <RefreshCw size={13} aria-hidden="true" />
            </button>
          </div>
          <div className="panel__body ac-table-wrap">
            {grids.error ? <p className="vf-empty">{grids.error}</p> : null}
            {grids.loading ? <p className="vf-empty">Chargement…</p> : null}
            {!grids.loading && !grids.error && (grids.data?.data ?? []).length === 0 ? (
              <p className="vf-empty">Aucune grille disponible.</p>
            ) : null}
            {!grids.loading && (grids.data?.data ?? []).length > 0 ? (
              <table className="vf-table">
                <thead>
                  <tr><th>Code</th><th>Libellé</th><th>Version</th><th>Seuil</th><th>État</th><th /></tr>
                </thead>
                <tbody>
                  {(grids.data?.data ?? []).map((grid) => (
                    <tr key={grid.id}>
                      <td className="ac-mono">{grid.code}</td>
                      <td>{grid.label}</td>
                      <td>{formatNumber(grid.version)}</td>
                      <td>{formatNumber(grid.passScore)}</td>
                      <td><span className="ac-chip">{grid.active ? 'Active' : 'Désactivée'}</span></td>
                      <td><button className="btn btn--outline ac-button--compact" type="button" onClick={() => setSelectedId(grid.id)}>Ouvrir</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </div>
        </section>
      </div>

      {selectedId ? (
        <section className="panel ac-section" aria-labelledby="grid-detail">
          <div className="panel__head">
            <h2 id="grid-detail">Détail de la grille</h2>
            <span className="panel__ref">{selectedId}</span>
          </div>
          <div className="panel__body">
            {detail.loading ? <p className="vf-empty">Chargement…</p> : null}
            {detail.error ? <p className="vf-empty">{detail.error}</p> : null}
            {selectedGrid ? (
              <>
                <p className="ac-meta">
                  Version {formatNumber(selectedGrid.version)} · créée le {formatDate(selectedGrid.createdAt, true)} · mise à jour le {formatDate(selectedGrid.updatedAt, true)}
                </p>
                <form className="admin-form" onSubmit={(event) => void handleUpdate(event)} noValidate>
                  <div className="field-row">
                    <label className="field">
                      <span>Libellé</span>
                      <input value={gridLabel} onChange={(event) => setGridLabel(event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Score de réussite</span>
                      <input type="number" min={1} max={100} value={gridPassScore} onChange={(event) => setGridPassScore(Number(event.target.value))} />
                    </label>
                  </div>
                  <label className="field">
                    <span>Description</span>
                    <textarea className="ac-textarea" rows={2} value={gridDescription} onChange={(event) => setGridDescription(event.target.value)} />
                  </label>
                  <label className="ac-check">
                    <input type="checkbox" checked={gridActive} onChange={(event) => setGridActive(event.target.checked)} />
                    Grille active
                  </label>
                  <div className="ac-actions">
                    <button className="btn btn--primary" type="submit" disabled={saving}>Enregistrer les métadonnées</button>
                    <button className="btn btn--danger" type="button" onClick={() => void handleDeactivate()} disabled={saving || !selectedGrid.active}>
                      Désactiver
                    </button>
                  </div>
                </form>
              </>
            ) : null}
          </div>
          <div className="panel__head"><h2>Critères</h2><span className="panel__ref">Poids total&nbsp;: {formatNumber(criteria.reduce((sum, item) => sum + item.weight, 0))}</span></div>
          <div className="panel__body ac-table-wrap">
            {!selectedGrid ? <p className="vf-empty">Sélectionnez une grille.</p> : (
              <>
                <table className="vf-table">
                  <thead>
                    <tr><th>Code</th><th>Libellé</th><th>Poids</th><th>Ordre</th><th>Actif</th><th /></tr>
                  </thead>
                  <tbody>
                    {criteria.map((criterion, index) => (
                      <tr key={`${criterion.code}-${index}`}>
                        <td><input className="ac-input--compact" value={criterion.code} onChange={(event) => updateCriterion(index, { code: event.target.value })} /></td>
                        <td><input className="ac-input--compact" value={criterion.label} onChange={(event) => updateCriterion(index, { label: event.target.value })} /></td>
                        <td><input className="ac-input--compact ac-input--number" type="number" min={1} max={100} value={criterion.weight} onChange={(event) => updateCriterion(index, { weight: Number(event.target.value) })} /></td>
                        <td><input className="ac-input--compact ac-input--number" type="number" min={0} value={criterion.sortOrder} onChange={(event) => updateCriterion(index, { sortOrder: Number(event.target.value) })} /></td>
                        <td><input type="checkbox" checked={criterion.active} onChange={(event) => updateCriterion(index, { active: event.target.checked })} /></td>
                        <td><button className="btn btn--outline ac-button--compact" type="button" onClick={() => setCriteria((previous) => previous.filter((_, position) => position !== index))} aria-label="Retirer le critère"><Trash2 size={12} aria-hidden="true" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="ac-actions ac-actions--spaced">
                  <button className="btn btn--outline" type="button" onClick={() => setCriteria((previous) => [...previous, emptyCriterion(previous.length)])}>Ajouter un critère</button>
                  <button className="btn btn--primary" type="button" onClick={() => void handleCriteriaSave()} disabled={saving}>Remplacer les critères</button>
                </div>
                <p className="ac-meta">L’enregistrement remplace la liste complète des critères, conformément au contrat.</p>
              </>
            )}
          </div>
        </section>
      ) : null}
    </>
  )
}
