import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Headphones,
  Info,
  KeyRound,
  MessageCircle,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
  Zap,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../lib/api/client'
import { Spinner } from '../components/Spinner'
import { useSession } from '../features/session/session-context'
import { requestOtp, verifyOtp } from '../features/session/session-api'
import type { OtpChannel } from '../features/session/session-api'

type AuthRole = 'CLIENT' | 'ELECTRICIAN' | 'MERCHANT' | 'COURIER'
type ClientMode = 'login' | 'register'
type Step = 'certification' | 'phone' | 'code'

const ROLE_META: {
  id: AuthRole
  label: string
  short: string
  icon: typeof Zap
  requiresCertification: boolean
}[] = [
  {
    id: 'CLIENT',
    label: 'Client',
    short: 'Trouver un électricien',
    icon: Zap,
    requiresCertification: false,
  },
  {
    id: 'ELECTRICIAN',
    label: 'Électricien',
    short: 'Interventions & matériel',
    icon: ShieldCheck,
    requiresCertification: true,
  },
  {
    id: 'MERCHANT',
    label: 'Boutique',
    short: 'Vente de matériel',
    icon: Store,
    requiresCertification: true,
  },
  {
    id: 'COURIER',
    label: 'Livreur',
    short: 'Livraison & scannage',
    icon: Truck,
    requiresCertification: true,
  },
]

const CHANNELS: { value: OtpChannel; label: string; icon: typeof MessageCircle }[] = [
  { value: 'WHATSAPP', label: 'WhatsApp', icon: MessageCircle },
  { value: 'SMS', label: 'SMS', icon: MessageSquare },
]

function normalizePhone(raw: string): string {
  const compact = raw.replace(/[\s.\-()]/g, '')

  if (compact.startsWith('00229')) return `+229${compact.slice(5)}`
  if (/^01\d{8}$/.test(compact)) return `+229${compact}`
  return compact
}

function isBeninPhone(value: string): boolean {
  return /^\+22901\d{8}$/.test(value)
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  return 'Une erreur inattendue est survenue. Réessayez dans un instant.'
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn } = useSession()

  const [role, setRole] = useState<AuthRole>('CLIENT')
  const [clientMode, setClientMode] = useState<ClientMode>('login')
  const [step, setStep] = useState<Step>('phone')

  const [certCode, setCertCode] = useState('')
  const [shopName, setShopName] = useState('')
  const [vehicleType, setVehicleType] = useState('Moto')
  const [supportRequested, setSupportRequested] = useState(false)

  const [phone, setPhone] = useState('')
  const [channel, setChannel] = useState<OtpChannel>('WHATSAPP')
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [resendIn, setResendIn] = useState(0)
  const [expiresIn, setExpiresIn] = useState(0)
  const codeInput = useRef<HTMLInputElement>(null)

  const activeRoleMeta = ROLE_META.find((r) => r.id === role) ?? ROLE_META[0]

  useEffect(() => {
    if (step !== 'code') return

    const timer = window.setInterval(() => {
      setResendIn((value) => Math.max(0, value - 1))
      setExpiresIn((value) => Math.max(0, value - 1))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [step])

  useEffect(() => {
    if (step === 'code') codeInput.current?.focus()
  }, [step])

  function handleSelectRole(nextRole: AuthRole) {
    setRole(nextRole)
    setError(null)
    setNotice(null)
    setSupportRequested(false)
    setStep(nextRole === 'CLIENT' ? 'phone' : 'certification')
  }

  function handleCertificationSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (certCode.trim().length < 4) {
      setError(
        'Saisissez le code de certification délivré par le service client ESAssist (ex: ESA-PRO-2026).',
      )
      return
    }
    if (role === 'MERCHANT' && shopName.trim().length < 2) {
      setError('Indiquez le nom de votre boutique de matériel électrique.')
      return
    }
    setStep('phone')
  }

  const channelLabel = channel === 'WHATSAPP' ? 'WhatsApp' : 'SMS'

  async function sendCode(targetPhone: string) {
    const result = await requestOtp(targetPhone, channel)
    setResendIn(result.resendAfterSeconds ?? result.retryAfterSeconds ?? 60)
    setExpiresIn(result.expiresInSeconds ?? 300)
    setStep('code')
    setCode('')
    setNotice(
      `Si ce numéro peut être utilisé, un code à 6 chiffres vient d’être envoyé par ${channelLabel}.`,
    )
  }

  async function handlePhoneSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    const normalized = normalizePhone(phone)
    if (!isBeninPhone(normalized)) {
      setError(
        'Saisissez un numéro béninois à 10 chiffres commençant par 01, par exemple +229 01 97 00 00 00.',
      )
      return
    }

    setPending(true)
    try {
      setPhone(normalized)
      await sendCode(normalized)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setPending(false)
    }
  }

  async function handleCodeSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (!/^\d{6}$/.test(code)) {
      setError('Le code comporte exactement 6 chiffres.')
      return
    }

    setPending(true)
    try {
      const tokens = await verifyOtp(phone, code)
      localStorage.setItem('ea24.authRole', role)
      if (certCode.trim()) {
        localStorage.setItem('ea24.certCode', certCode.trim())
      }
      signIn(tokens, phone)

      const from = (location.state as { from?: string } | null)?.from
      const destination = tokens.isNewUser
        ? '/connexion/profil'
        : from?.startsWith('/app')
          ? from
          : '/app'

      navigate(destination, { replace: true })
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setPending(false)
    }
  }

  async function handleResend() {
    setError(null)
    setPending(true)
    try {
      await sendCode(phone)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setPending(false)
    }
  }

  const expired = step === 'code' && expiresIn === 0
  const totalSteps = activeRoleMeta.requiresCertification ? 3 : 2
  const currentStepNum =
    step === 'certification' ? 1 : step === 'phone' ? (activeRoleMeta.requiresCertification ? 2 : 1) : totalSteps

  return (
    <div className="auth-page">
      <section className="auth-panel auth-panel--wide" aria-labelledby="login-title">
        {/* Sélecteur des 4 profils ESAssist */}
        <div className="role-picker" role="tablist" aria-label="Choisir votre espace">
          {ROLE_META.map(({ id, label, short, icon: Icon }) => {
            const active = role === id
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectRole(id)}
                className={`role-tab ${active ? 'role-tab--active' : ''}`}
              >
                <span className="role-tab__icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="role-tab__text">
                  <strong>{label}</strong>
                  <small>{short}</small>
                </span>
              </button>
            )
          })}
        </div>

        <div className="auth-panel__meta">
          <span className="auth-step">
            Parcours {activeRoleMeta.label} · Étape {currentStepNum}/{totalSteps}
          </span>
          {role === 'CLIENT' ? (
            <div className="auth-mode-switch" role="group" aria-label="Mode client">
              <button
                type="button"
                className={`auth-mode-btn ${clientMode === 'login' ? 'is-active' : ''}`}
                onClick={() => setClientMode('login')}
              >
                Se connecter
              </button>
              <button
                type="button"
                className={`auth-mode-btn ${clientMode === 'register' ? 'is-active' : ''}`}
                onClick={() => setClientMode('register')}
              >
                S’inscrire
              </button>
            </div>
          ) : null}
        </div>

        <h1 id="login-title">
          {step === 'certification'
            ? `Certification ${activeRoleMeta.label}`
            : step === 'phone'
              ? role === 'CLIENT'
                ? clientMode === 'login'
                  ? 'Connexion client'
                  : 'Créer un compte client'
                : `Numéro ${activeRoleMeta.label}`
              : 'Vérifier le code'}
        </h1>

        <p className="auth-panel__lead">
          {step === 'certification'
            ? 'Pour ouvrir un compte professionnel sur ESAssist, saisissez la certification délivrée par notre service client. L’administrateur validera votre accès.'
            : step === 'phone'
              ? role === 'CLIENT'
                ? clientMode === 'login'
                  ? 'Déjà inscrit ? Entrez votre numéro pour recevoir votre code OTP et accéder aux électriciens de votre zone.'
                  : 'Nouveau client ? Vérifiez votre numéro par code OTP puis complétez votre localisation en 30 secondes.'
                : 'Confirmez maintenant votre numéro de téléphone professionnel par WhatsApp ou SMS.'
              : `Code envoyé au ${phone} par ${channelLabel}. Saisissez les 6 chiffres reçus.`}
        </p>

        {error ? (
          <div className="auth-alert auth-alert--error" role="alert">
            <AlertCircle size={20} aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {notice && !error ? (
          <div className="auth-alert auth-alert--info" role="status">
            <Info size={20} aria-hidden="true" />
            <span>{notice}</span>
          </div>
        ) : null}

        {step === 'certification' ? (
          <form className="auth-form" onSubmit={handleCertificationSubmit} noValidate>
            <div className="field">
              <label htmlFor="certCode">Numéro / Code de certification ESAssist</label>
              <input
                id="certCode"
                type="text"
                placeholder="Ex : ESA-PRO-2026-041"
                value={certCode}
                onChange={(e) => setCertCode(e.target.value)}
                required
              />
              <p className="field__hint">
                Délivré par le service client ESAssist après contrôle de votre dossier.
              </p>
            </div>

            {role === 'MERCHANT' ? (
              <div className="field">
                <label htmlFor="shopName">Nom de la boutique de matériel électrique</label>
                <input
                  id="shopName"
                  type="text"
                  placeholder="Ex : Électricité Moderne Akpakpa"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />
              </div>
            ) : null}

            {role === 'COURIER' ? (
              <div className="field">
                <label htmlFor="vehicleType">Moyen de transport & module de scannage</label>
                <select
                  id="vehicleType"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                >
                  <option value="Moto">Moto (scannage QR activé)</option>
                  <option value="Tricycle">Tricycle (colis volumineux)</option>
                  <option value="Véhicule">Véhicule utilitaire</option>
                </select>
                <p className="field__hint">
                  <QrCode size={14} aria-hidden="true" /> Le scannage des colis en boutique et chez
                  l’électricien est inclus dans votre espace livreur.
                </p>
              </div>
            ) : null}

            <div className="cert-support-box">
              <Headphones size={18} aria-hidden="true" />
              <div>
                <strong>Pas encore de certification ?</strong>
                <p>
                  Contactez le service client ESAssist pour passer la vérification et recevoir votre
                  code d’inscription.
                </p>
              </div>
              <button
                type="button"
                className="btn btn--outline btn--sm"
                onClick={() => setSupportRequested(true)}
              >
                {supportRequested ? 'Demande notée' : 'Contacter le service client'}
              </button>
            </div>

            {supportRequested ? (
              <div className="auth-alert auth-alert--info" role="status">
                <BadgeCheck size={18} aria-hidden="true" />
                <span>
                  Service client ESAssist (Cotonou) : joignez le support au +229 01 97 00 00 00 ou
                  sur WhatsApp pour recevoir votre certification sous 24h.
                </span>
              </div>
            ) : null}

            <div className="auth-actions">
              <button className="btn btn--primary" type="submit">
                <span>Continuer vers le téléphone</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </form>
        ) : step === 'phone' ? (
          <form className="auth-form" onSubmit={handlePhoneSubmit} noValidate>
            <div className="field">
              <label htmlFor="phone">Numéro de téléphone</label>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+229 01 97 00 00 00"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value)
                  setPhoneError(null)
                }}
                onBlur={() => {
                  if (!phone.trim()) return
                  setPhoneError(
                    isBeninPhone(normalizePhone(phone))
                      ? null
                      : 'Numéro béninois attendu : 10 chiffres commençant par 01, précédés de +229.',
                  )
                }}
                aria-describedby="phone-help"
                aria-invalid={phoneError ? true : undefined}
                autoFocus
                required
              />
              {phoneError ? (
                <p className="field__error" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  {phoneError}
                </p>
              ) : null}
              <p className="field__hint" id="phone-help">
                10 chiffres commençant par 01, indicatif +229 inclus.
              </p>
            </div>

            <fieldset className="channel">
              <legend>Canal d’envoi du code</legend>
              <div className="channel__options">
                {CHANNELS.map(({ value, label, icon: Icon }) => (
                  <label
                    key={value}
                    className={
                      channel === value ? 'channel__option channel__option--active' : 'channel__option'
                    }
                  >
                    <input
                      type="radio"
                      name="channel"
                      value={value}
                      checked={channel === value}
                      onChange={() => setChannel(value)}
                    />
                    <Icon size={20} aria-hidden="true" />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="auth-actions">
              <button className="btn btn--primary" type="submit" disabled={pending}>
                {pending ? <Spinner /> : <Smartphone size={17} aria-hidden="true" />}
                {pending ? 'Envoi en cours…' : 'Recevoir le code'}
              </button>
              {activeRoleMeta.requiresCertification ? (
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => setStep('certification')}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  Modifier la certification
                </button>
              ) : null}
            </div>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleCodeSubmit} noValidate>
            <div className="field">
              <label htmlFor="code">Code à 6 chiffres</label>
              <input
                ref={codeInput}
                id="code"
                name="code"
                className="otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                aria-describedby="code-help"
                required
              />
              <p className="field__hint" id="code-help">
                {expired
                  ? 'Ce code a expiré. Demandez-en un nouveau.'
                  : `Valable encore ${Math.floor(expiresIn / 60)} min ${String(expiresIn % 60).padStart(2, '0')} s · 3 tentatives maximum.`}
              </p>
            </div>

            <div className="auth-actions">
              <button
                className="btn btn--primary"
                type="submit"
                disabled={pending || expired}
              >
                {pending ? <Spinner /> : <KeyRound size={17} aria-hidden="true" />}
                {pending ? 'Vérification…' : 'Valider le code'}
              </button>

              <button
                className="btn btn--outline"
                type="button"
                onClick={handleResend}
                disabled={pending || resendIn > 0}
              >
                {pending ? <Spinner /> : null}
                {resendIn > 0 ? `Renvoyer le code (${resendIn} s)` : 'Renvoyer le code'}
              </button>
            </div>

            <button
              className="auth-link"
              type="button"
              onClick={() => {
                setStep('phone')
                setError(null)
                setNotice(null)
              }}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              Modifier le numéro
            </button>
          </form>
        )}

        <div className="auth-divider" />

        <button className="btn btn--quiet" type="button" onClick={() => navigate('/')}>
          <ArrowLeft size={16} aria-hidden="true" />
          Retour à l’accueil
        </button>
      </section>
    </div>
  )
}
