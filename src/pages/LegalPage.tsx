export function LegalPage() {
  return (
    <div className="container-s max-w-3xl py-14">
      <h1 className="text-4xl font-medium">Mentions légales et conditions</h1>
      <div className="mt-8 space-y-6 leading-relaxed text-mauve-600">
        <section>
          <h2 className="text-2xl font-medium">Éditeur</h2>
          <p className="mt-2">Accord Perdu, projet en phase de test (MVP). Contact : contact@accordperdu.example. À compléter : raison sociale, adresse, SIRET, directrice de la publication.</p>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Hébergement</h2>
          <p className="mt-2">Site hébergé par GitHub Pages (GitHub Inc.), données hébergées par Supabase (région Union européenne). À compléter selon la configuration finale.</p>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Conditions d'utilisation</h2>
          <p className="mt-2">
            La recherche est gratuite et ne nécessite pas de compte. Les pourcentages de ressemblance, les prix et les enseignes sont
            indicatifs. Les suggestions marquées « Suggestion IA » sont générées automatiquement et n'ont pas été vérifiées par une
            conseillère. Les contributions des conseillères sont relues avant publication ; Accord Perdu peut refuser ou retirer un
            contenu inexact. Accord Perdu n'est affilié à aucune marque.
          </p>
        </section>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="container-s max-w-3xl py-14">
      <h1 className="text-4xl font-medium">Confidentialité et données</h1>
      <div className="mt-8 space-y-6 leading-relaxed text-mauve-600">
        <section>
          <h2 className="text-2xl font-medium">Ce que nous collectons</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li><strong>Sans compte</strong> : rien qui vous identifie. Nous comptons les recherches (type et texte) et les clics vers les marques, de façon anonyme, pour mesurer l'intérêt du service. Vous pouvez refuser cette mesure.</li>
            <li><strong>Avec un compte</strong> : email, prénom ou nom affiché, date de votre consentement et historique de vos recherches (visible par vous seule).</li>
            <li><strong>Conseillères</strong> : en plus, les informations de candidature (boutique, ville, spécialités, expérience) et vos contributions.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Ce que nous n'utilisons pas</h2>
          <p className="mt-2">Aucun cookie publicitaire, aucune revente de données personnelles. Les polices sont hébergées sur nos propres serveurs : aucun appel à des services tiers de suivi.</p>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Vos droits</h2>
          <p className="mt-2">
            Vous pouvez à tout moment supprimer votre compte et vos données depuis « Mon compte ». Pour toute autre demande (accès,
            rectification, portabilité), écrivez à contact@accordperdu.example. Vous pouvez aussi saisir la CNIL.
          </p>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Durée de conservation</h2>
          <p className="mt-2">Les données de compte sont conservées tant que le compte est actif. Les mesures anonymes sont conservées 24 mois au maximum.</p>
        </section>
      </div>
    </div>
  );
}
