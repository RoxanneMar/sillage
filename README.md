# Accord Perdu

*Retrouver les senteurs d'autrefois.*

Application web installable (PWA, mobile d'abord) qui aide le grand public à retrouver une alternative actuelle à un parfum arrêté
ou reformulé. Les recommandations de conseillères en parfumerie vérifiées passent avant les suggestions de l'IA.

Stack : Vite, React 19, TypeScript, Tailwind CSS 3, React Router, Supabase (Postgres, Auth, RLS, Edge Functions), API Claude pour l'IA.
Budget de fonctionnement du MVP : 0 € d'hébergement (GitHub Pages + offre gratuite Supabase) + consommation de l'API Claude.

## Démarrage rapide (mode démo, sans aucun compte)

```bash
npm install
npm run dev
```

Sans variables Supabase, l'app démarre en **mode démo** : données fictives dans le navigateur, IA simulée par un moteur local,
activité fictive dans le tableau de bord. Comptes de démonstration (mot de passe `demo`, boutons de connexion rapide sur la page Connexion) :

| Compte | Rôle |
| --- | --- |
| `client@accordperdu.demo` | grand public (historique) |
| `conseillere@accordperdu.demo` | conseillère validée |
| `admin@accordperdu.demo` | admin |

Une candidature conseillère en attente (Margaux) est prête à être validée dans l'espace admin.

Scénarios à essayer :
- **Par nom** : « Cuir d'Automne » (3 recommandations), « Mimosa d'Hiver » (aucune recommandation validée : l'IA prend le relais).
- **Par souvenir** : « Réconfortant, comme un fauteuil en cuir près d'un feu de cheminée ».
- **Questionnaire guidé** : pour offrir, ambré + gourmand, 50 à 100 €, Sephora.
- **Résultats** : tri (ressemblance, prix), filtres (budget, enseigne, vérifiées uniquement), partage cadeau.
- **Compte** : inscription avec consentement, historique, suppression du compte.
- **Conseillère** : candidature, proposition d'alternative (prix, enseignes), confirmation des alternatives des collègues, modification de fiche.
- **Admin** : statistiques, validation des conseillères, des contributions et des fiches.

## Charte graphique

| Rôle | Couleur |
| --- | --- |
| Lime Moss (vérifié, validation, ressemblance) | `#72B01D` |
| Rosy Copper (bouton principal) | `#D5573B` |
| Almond Silk (bouton secondaire, fonds) | `#E6CCBE` |
| Mauve Shadow (texte, zones sombres, logo) | `#6D435A` |
| Noir / Blanc | `#141012` / `#FFFFFF` |

Titres en Playfair Display, texte en Inter, logo manuscrit (La Belle Aurore). Polices auto-hébergées (`@fontsource`), sans appel à Google Fonts.
Icônes d'application « Ap » générées dans `public/icons/`.

## Mise en production

### 1. Supabase
1. Créer un projet Supabase (région Europe, ex. Paris).
2. Appliquer le schéma puis les données de test :
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push
   psql "<chaîne de connexion>" -f supabase/seed.sql
   ```
   ou coller `supabase/migrations/*.sql` puis `supabase/seed.sql` dans l'éditeur SQL du dashboard.
3. Déployer la fonction IA et sa clé :
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=<votre clé>
   npx supabase functions deploy ai-match
   ```
4. Authentication > URL configuration : URL du site `https://<compte>.github.io/<dépôt>/`.
5. Devenir admin : créer son compte sur le site, puis dans l'éditeur SQL :
   ```sql
   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'votre@email.fr');
   ```

### 2. Site (GitHub Pages)
1. Créer `.env.production` avec `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (valeurs publiques du projet).
2. Settings > Pages > Source : **GitHub Actions**. Chaque push sur `main` redéploie le site (`.github/workflows/deploy.yml`).

## Architecture

```
src/
  lib/backend/types.ts     Contrat d'accès aux données (Backend)
  lib/backend/supabase.ts  Implémentation Supabase
  lib/backend/demo.ts      Implémentation démo (localStorage), mêmes règles d'accès que la RLS
  lib/search.ts            Recherche : conseillères d'abord, IA en complément, budgets, encodage URL
  lib/notes.ts             Notes, familles, lexique émotionnel, questionnaire guidé
  lib/localEngine.ts       Moteur local (démo / secours), toujours étiqueté « Suggestion IA »
  lib/consent.ts           Mesure d'audience anonyme (refusable)
  lib/pwa.ts               Service worker et installation
  data/seed.ts             Base de test : 4 parfums disparus (génère supabase/seed.sql via npm run seed:sql)
supabase/
  migrations/              Schéma, fonctions (stats, validation, RGPD) et RLS
  functions/ai-match/      Edge function IA (souvenir -> notes, suggestions avec prix et enseignes)
public/                    manifest, service worker, icônes
```

### Règles métier
- 3 à 5 alternatives : d'abord les alternatives vérifiées par des conseillères (les plus proches en premier), puis les suggestions IA dans une section « non vérifiées ».
- Indice de confiance : nombre de conseillères qui confirment une alternative (cases à cocher dans l'espace conseillère).
- Une conseillère doit être validée par l'admin avant de contribuer. Ses contributions et ses modifications de fiches sont relues.
- Une contribution modifiée par son autrice repasse en relecture (trigger SQL).
- Les suggestions IA sont conservées (`source = 'ai'`, en attente) pour relecture et pour recevoir des retours.

### Indicateurs suivis
Nombre de recherches (par mode, par jour), comptes créés, clics vers les liens marques, taux de retours positifs, parfums disparus
les plus recherchés : onglet Statistiques de l'admin (fonction SQL `admin_stats`).

### RGPD
- Consentement explicite à l'inscription (date enregistrée), page Confidentialité.
- Suppression du compte par la personne elle-même (`delete_my_account`) : compte, historique et confirmations effacés ; contributions publiées anonymisées.
- Mesure d'audience anonyme (aucune donnée personnelle), refusable depuis le bandeau.
- Polices auto-hébergées, pas de traceur tiers.

### IA
L'edge function `ai-match` appelle Claude (`claude-opus-5-5`, effort `low`, sorties structurées validées par Zod). Le prompt système impose :
uniquement des parfums actuellement commercialisés, signaler l'incertitude, prix et enseignes indicatifs, ne jamais se présenter comme
une conseillère, ne pas inventer d'URL. En cas d'erreur, le site bascule sur le moteur local et l'indique.

### Version Pro (prévue, non développée)
Le contrat `Backend` et l'enum `app_role` sont prévus pour l'extension : rôle boutique, filtrage par stock, fiches argumentaires,
mode présentation client, statistiques boutique, sans toucher au parcours grand public.

## Hors périmètre du MVP
Application native, version Pro payante, paiement, abonnement et affiliation, fonctions communautaires, vente d'insights, gestion des stocks.

## À faire avant l'ouverture aux testeurs
- Remplacer les 4 parfums fictifs par de vrais parfums disparus (via l'espace conseillère) et vérifier régulièrement que les alternatives sont toujours en vente.
- Compléter les mentions légales (éditeur, hébergeur).
- Limiter le débit de l'edge function et des insertions anonymes (anti-abus).
