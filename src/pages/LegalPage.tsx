export default function LegalPage() {
  return (
    <div className="container-s max-w-3xl py-14">
      <h1 className="text-4xl font-medium">Mentions légales</h1>
      <div className="mt-8 space-y-6 leading-relaxed text-brun-600">
        <section>
          <h2 className="text-2xl font-medium">Éditeur</h2>
          <p className="mt-2">Sillage, projet en phase de test (MVP). Contact : contact@sillage.example. À compléter : raison sociale, adresse, SIRET, directeur de la publication.</p>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Hébergement</h2>
          <p className="mt-2">Données hébergées par Supabase. À compléter selon l'hébergeur du site.</p>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Données personnelles</h2>
          <p className="mt-2">
            Les recherches sont enregistrées de façon anonyme (type et texte de la recherche, date) pour améliorer le service. Les
            comptes conseillères stockent un email et un nom d'affichage. Vous pouvez demander la suppression de vos données à
            l'adresse de contact.
          </p>
        </section>
        <section>
          <h2 className="text-2xl font-medium">Suggestions et marques</h2>
          <p className="mt-2">
            Les pourcentages de ressemblance sont des estimations indicatives. Les suggestions marquées « Suggestion IA » sont
            générées automatiquement et n'ont pas été vérifiées par une conseillère. Les noms de marques appartiennent à leurs
            propriétaires respectifs ; Sillage n'est affilié à aucune marque.
          </p>
        </section>
      </div>
    </div>
  );
}
