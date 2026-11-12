# Sillage

Application web (mobile first) qui aide le grand public à retrouver une alternative actuelle à un parfum arrêté ou reformulé.
Les recommandations des conseillères en parfumerie passent toujours en premier ; l'IA complète quand la base ne suffit pas.

Stack : Vite, React 19, TypeScript, Tailwind CSS 3, React Router, Supabase (Postgres, Auth, RLS, Edge Functions), API Claude pour l'IA.

## Démarrage rapide (mode démo, sans aucun compte)

```bash
npm install
npm run dev
```

Sans variables Supabase, l'app démarre en **mode démo** : données fictives dans le navigateur (localStorage), IA simulée par
un moteur local (lexique émotionnel et comparaison de pyramides olfactives). Comptes de démonstration (mot de passe `demo`) :

| Compte | Rôle |
| --- | --- |
| `conseillere@sillage.demo` | conseillère |
| `admin@sillage.demo` | admin |

Des boutons de connexion rapide sont proposés sur la page de connexion. Le bandeau « Mode démo » permet de tout réinitialiser.

Scénarios à essayer :
- Par nom : « Cuir d'Automne » (3 recommandations de conseillères) ; « Mimosa d'Hiver » (aucune recommandation validée, l'IA prend le relais) ; « Lait de Riz » (1 conseillère + IA en complément).
- Par notes : vanille, ambre, bergamote.
- Par souvenir : « Réconfortant, comme un fauteuil en cuir près d'un feu de cheminée ».
- Conseillère : proposer une alternative, la voir « En attente ». Admin : la valider, elle apparaît dans les résultats.

## Passage en production avec Supabase

1. Créer un projet Supabase, puis lier le dossier :
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>
   ```
2. Appliquer le schéma (tables, RLS, trigger de profil) puis les données d'exemple :
   ```bash
   npx supabase db push
   psql "<chaîne de connexion>" -f supabase/seed.sql
   ```
   (ou coller `supabase/migrations/*.sql` puis `supabase/seed.sql` dans l'éditeur SQL du dashboard).
3. Déployer la fonction IA et sa clé :
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=<votre clé>
   npx supabase functions deploy ai-match
   ```
4. Créer `.env` à partir de `.env.example` avec `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`, puis `npm run build`.
5. Auth : dans Authentication > URL configuration, renseigner l'URL du site (lien de confirmation email).
6. **Devenir admin** : créez votre compte via « Connexion conseillère », puis dans l'éditeur SQL :
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'votre@email.fr');
   ```
   Le rôle ne peut pas être modifié depuis l'application (seule la colonne `display_name` est modifiable par l'utilisateur).

Hébergement statique sans réécriture d'URL : `VITE_ROUTER=hash`.

## Architecture

```
src/
  lib/backend/types.ts     Contrat d'accès aux données (Backend)
  lib/backend/supabase.ts  Implémentation Supabase
  lib/backend/demo.ts      Implémentation démo (localStorage), mêmes règles d'accès que la RLS
  lib/search.ts            Orchestration : conseillères d'abord, IA en complément, repli local si l'IA échoue
  lib/notes.ts             Référentiel de notes, familles, lexique émotionnel, similarité
  lib/localEngine.ts       Moteur local (démo / secours), résultats toujours étiquetés « Suggestion IA »
  data/seed.ts             Données d'exemple (source unique, génère supabase/seed.sql via npm run seed:sql)
  pages/                   Accueil, recherche, résultats, fiche parfum, auth, espace conseillère, admin
supabase/
  migrations/              Schéma + RLS
  functions/ai-match/      Edge function IA (interprétation du souvenir, suggestions)
  seed.sql                 Données d'exemple générées
```

### Règles métier
- Les résultats affichent 3 à 5 cartes. Les alternatives de conseillères validées sont triées en premier. Si elles sont moins de 3, l'IA complète.
- Les suggestions IA portent toujours le badge « Suggestion IA » et un avertissement (« Piste à confirmer » quand l'IA se dit incertaine).
- Les suggestions IA sont enregistrées en base (`source = 'ai'`, `status = 'pending'`) : l'admin peut les relire dans l'onglet « Suggestions IA » et elles peuvent recevoir des retours utile / pas pertinent.
- Une fiche de parfum disparu créée par une conseillère est elle aussi en attente ; elle est validée en même temps que la contribution associée.

### Écarts par rapport au schéma demandé
- `discontinued_perfumes` : ajout de `status` et `created_by` (modération des fiches créées par les conseillères).
- `alternatives` : ajout de `contributor_name` (nom affiché sur la recommandation, la table `profiles` n'étant pas publique) et `uncertain` (incertitude signalée par l'IA). `discontinued_perfume_id` est nullable pour les suggestions IA issues d'une recherche par notes ou souvenir.
- Vue `feedback_stats` (lecture admin) pour afficher les votes dans la modération.

### RLS (résumé)
| Table | Lecture | Écriture |
| --- | --- | --- |
| discontinued_perfumes | public si `approved`, auteur, admin | insertion conseillère (`pending`), modification admin |
| alternatives | public si `approved`, auteur, admin | insertion conseillère (`advisor` + `pending`), validation admin, IA via clé service |
| profiles | soi-même, admin | `display_name` uniquement |
| feedback, searches | admin | insertion publique |

### IA
L'edge function `ai-match` appelle Claude (`claude-opus-5-5`, effort `low`, sorties structurées validées par Zod). Le prompt système impose :
uniquement des parfums actuellement commercialisés, signaler l'incertitude, ne jamais se présenter comme une conseillère, ne pas inventer d'URL.
En cas d'erreur, le front bascule sur le moteur local et l'indique à l'utilisateur.

### Version Pro (prévue, non développée)
Le contrat `Backend` et l'enum `app_role` sont prévus pour l'extension : ajouter un rôle (ex. `pro`) et des méthodes dédiées
(historique client, fiches argumentaires) sans toucher au parcours grand public.

## À faire avant un lancement public
- Remplacer les marques et liens fictifs (`example.com`) par de vraies données.
- Limiter le débit de l'edge function et des insertions `feedback` / `searches` (anti-abus).
- Compléter les mentions légales.
