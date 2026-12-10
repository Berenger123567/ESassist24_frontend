import { ChevronDown } from 'lucide-react'

const FAQS = [
  {
    q: 'Comment ESAssist certifie-t-il les électriciens, boutiques et livreurs\u00a0?',
    a: "Pour ouvrir un compte professionnel, le candidat contacte le service client ESAssist afin d'obtenir sa certification. L'administrateur vérifie ensuite le dossier, les pièces justificatives et le certificat avant d'activer le compte.",
  },
  {
    q: 'Que voit un client sur la plateforme\u00a0?',
    a: "Le client recherche uniquement des électriciens disponibles dans sa zone par géolocalisation, exactement comme sur une application VTC. Les boutiques de matériel et les livreurs sont réservés à la chaîne professionnelle.",
  },
  {
    q: "Dois-je payer avant l'intervention\u00a0?",
    a: "Non. L'électricien vous soumet un devis avant de démarrer les travaux. Vous validez ou refusez librement avant toute facturation.",
  },
  {
    q: 'Comment fonctionnent les achats de matériel et la livraison\u00a0?',
    a: "L'électricien commande ses équipements auprès des boutiques partenaires référencées. La boutique peut ensuite faire appel à un livreur ESAssist, qui scanne le colis à la prise en charge et à la remise.",
  },
  {
    q: 'Comment fonctionne la connexion pour un client\u00a0?',
    a: "Simple et rapide : vous entrez votre numéro béninois (+229) et recevez un code à 6 chiffres par WhatsApp ou SMS. Si vous avez déjà un compte, vous êtes connecté directement.",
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
            Tout ce que vous devez savoir avant de commencer sur ESAssist.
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
