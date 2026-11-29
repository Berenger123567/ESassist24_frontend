import { ChevronDown } from 'lucide-react'

const FAQS = [
  {
    q: 'Comment ÉLECTRO ASSIST vérifie-t-il les électriciens\u00a0?',
    a: "Chaque dossier est examiné manuellement par notre équipe avant activation du compte. Nous vérifions les pièces justificatives, les certificats professionnels et l'adresse. Un badge \"Certifié ÉLECTRO ASSIST\" est attribué uniquement après validation.",
  },
  {
    q: "Dois-je payer avant l'intervention\u00a0?",
    a: "Non. L'électricien vous envoie un devis détaillé avant d'intervenir. Vous acceptez ou refusez librement. Aucun paiement ne vous est demandé avant que vous ayez validé le devis.",
  },
  {
    q: 'Que se passe-t-il si je ne suis pas satisfait\u00a0?',
    a: "Après chaque intervention, vous pouvez laisser un avis authentifié. Notre centre de confiance traite les réclamations. Les électriciens ayant des évaluations négatives répétées peuvent voir leur compte suspendu.",
  },
  {
    q: 'La plateforme est-elle disponible dans toutes les villes du Bénin\u00a0?',
    a: "Nous démarrons à Cotonou et étendons progressivement notre réseau. Si votre ville n'est pas encore couverte, inscrivez-vous et nous vous notifierons dès l'ouverture dans votre zone.",
  },
  {
    q: 'Comment fonctionne la connexion à la plateforme\u00a0?',
    a: "Pas de mot de passe. Vous entrez votre numéro béninois (+229) et recevez un code à 6 chiffres par WhatsApp ou SMS. Ce code vous connecte instantanément à votre espace.",
  },
]

export function FaqSection() {
  return (
    <section className="ld-faq" id="faq" aria-labelledby="faq-title">
      <div className="ld-faq__inner">
        <div className="ld-faq__head">
          <p className="ld-faq__kicker">Questions fréquentes</p>
          <h2 id="faq-title">Vous avez des questions&nbsp;?</h2>
          <p className="ld-faq__lead">
            Tout ce que vous devez savoir avant de commencer.
          </p>
        </div>

        <div className="ld-faq__list">
          {FAQS.map(({ q, a }) => (
            <details key={q} className="ld-faq__item">
              <summary className="ld-faq__question">
                <span>{q}</span>
                <ChevronDown size={20} className="ld-faq__chevron" aria-hidden="true" />
              </summary>
              <p className="ld-faq__answer">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
