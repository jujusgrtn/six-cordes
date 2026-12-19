# CLAUDE.md — Six Cordes

Instructions pour Claude Code (extension VS Code) sur ce dépôt. Réponds en français.

## Le projet

Six Cordes est une application web d'apprentissage de la guitare dans l'esprit de Duolingo. Elle est publiée sur **GitHub Pages**, depuis la racine de la branche `main`.

- **Apprendre** : parcours de leçons sur les notes du manche (« quelle est cette note ? » et « touche la bonne case »), avec XP, étoiles, série de jours et entraînement libre.
- **Oreille** : reconnaître une note, un intervalle ou un type d'accord.
- **Gammes** : 12 gammes et modes sur tout le manche ou sur 5 positions CAGED.
- **Accords** : recherche de doigtés, identification d'un accord, suites d'accords avec accompagnement.
- **Profil** : statistiques, réglages (Do Ré Mi ou C D E, son, objectif quotidien), état du mode hors ligne et installation.
- **PWA** : installable et utilisable hors ligne grâce à un service worker (`sw.js`) et un manifeste.

## Stack et règles à respecter

- **HTML, CSS et JavaScript natifs (modules ES)**. Aucun framework, aucune dépendance d'exécution, aucune étape de build. Le site doit fonctionner tel quel sur GitHub Pages. N'ajoute ni bundler, ni `package.json` de build, ni CDN sans que je le demande.
- **Mobile first** : styles de base pour mobile, puis `@media (min-width: 36em)` pour la tablette et `@media (min-width: 60em)` pour le bureau. Le manche passe à la verticale quand son conteneur fait moins de 560 px (`BREAKPOINT` dans `js/fretboard.js`).
- **Code certifié W3C** : tout HTML, CSS et SVG produit, y compris le HTML généré en JavaScript, doit passer le Nu Html Checker sans erreur ni avertissement (voir « Vérifications »).
- **Accessibilité** : éléments interactifs utilisables au clavier, `aria-label` sur les cases du manche, `aria-live` sur les retours de réponse, `prefers-reduced-motion` respecté, contraste suffisant en thème clair comme sombre.
- **Navigation par hash** (`#/apprendre`, `#/oreille`, `#/gammes`, `#/accords`, `#/profil`, `#/lecon/<id>`, `#/entrainement`, `#/test/<unité>` pour un test de passage, `#/test/niveau` pour le test de niveau). Garde ce système : il évite les erreurs 404 sur GitHub Pages.
- **Chemins relatifs uniquement** (`css/…`, `js/…`). Le site est servi depuis `/<nom-du-dépôt>/`.
- **Progression** enregistrée dans `localStorage`, sous la clé `six-cordes:v1`. Si la structure change, garde la compatibilité ou change de version de clé.
- **Son** synthétisé avec Web Audio (Karplus-Strong). N'ajoute pas de fichiers audio.
- **Mode hors ligne** (`sw.js`) : les fichiers de la liste `ASSETS` sont mis en cache à l'installation. Ensuite, le réseau est prioritaire et le cache sert de secours.
  - **Si tu ajoutes, renommes ou supprimes un fichier servi par le site, mets à jour `ASSETS` dans `sw.js` et incrémente `VERSION`** (`six-cordes-v1` → `six-cordes-v2`…). Sinon, ce fichier ne sera pas disponible hors ligne.
  - Les chemins de `ASSETS` et du manifeste restent relatifs (`./…`).
- **Interface en français** avec la typographie française : espace avant « : ? ! », apostrophe typographique ’.

## Structure

```
index.html             coquille : barre du haut, navigation, <main id="app">, boîte de dialogue
manifest.webmanifest   manifeste PWA (nom, icônes, couleurs, start_url relative)
sw.js                  service worker (cache hors ligne)
icons/                 icônes PNG 192, 512, maskable 512, apple-touch-icon 180
favicon.svg
.nojekyll              désactive Jekyll sur GitHub Pages
css/style.css     tous les styles (variables CSS, thème sombre automatique)
js/app.js         routeur et vues (apprendre, oreille, leçon, gammes, accords, profil)
js/theory.js      théorie : notes, orthographe des intervalles, gammes, accords, doigtés,
                  identification d'accords, positions CAGED, suites d'accords
js/fretboard.js   rendu SVG du manche et des diagrammes d'accords
js/lessons.js     parcours, unités d'oreille, génération des questions
js/store.js       progression et réglages (localStorage)
js/audio.js       son de corde pincée et ordonnanceur d'accompagnement
```

Les cordes sont indexées de 0 (Mi grave) à 5 (Mi aigu), et les cases de 0 (à vide) à 15. Les hauteurs sont en MIDI (accordage standard : 40 45 50 55 59 64).

## Lancer en local

Les modules ES ne se chargent pas en `file://`. Lance un serveur dans le dossier du projet :

```
python3 -m http.server 8000
```

puis ouvre http://localhost:8000. Tu peux aussi utiliser l'extension VS Code « Live Server ».

## Vérifications avant chaque commit

1. Syntaxe JavaScript :
   ```
   for f in js/*.js sw.js; do node --check "$f" || exit 1; done
   python3 -m json.tool manifest.webmanifest > /dev/null
   ```
2. Validation W3C (nécessite Java et Node) :
   ```
   npx --yes -p vnu-jar vnu --also-check-css --also-check-svg index.html favicon.svg
   npx --yes -p vnu-jar vnu --css css/style.css
   ```
   Sans Java, utilise https://validator.w3.org/nu/ et https://jigsaw.w3.org/css-validator/.
3. Si tu modifies du HTML généré dans `js/app.js`, vérifie aussi le rendu. Charge la vue dans le navigateur, copie le DOM (`document.documentElement.outerHTML`) dans un fichier temporaire et valide-le de la même façon. Ne commite pas ce fichier.
4. Contrôle visuel sur mobile (375 px) et sur bureau (≥ 1280 px), sans erreur dans la console.
5. Si des fichiers ont été ajoutés, renommés ou supprimés : `ASSETS` et `VERSION` sont à jour dans `sw.js`. Pour tester le mode hors ligne : DevTools → Application → Service workers, puis cocher « Offline » et recharger.

## Git et GitHub

Je crée moi-même le dépôt vide sur GitHub. Ne crée pas de dépôt et ne change pas sa visibilité.

### Premier envoi

Si le dossier n'est pas encore un dépôt Git, ou s'il n'a pas de remote :

```
git init
git branch -M main
git add .
git commit -m "Première version de Six Cordes"
git remote add origin <URL-du-dépôt>
git push -u origin main
```

Si je ne t'ai pas donné l'URL du dépôt, demande-la avant d'ajouter le remote.

### Envois suivants

```
git status
git add <fichiers>
git commit -m "<message>"
git push
```

- Messages de commit en français, à l'impératif, courts et précis. Exemples : « Ajoute le mode gaucher », « Corrige l'orthographe des intervalles ».
- Lance les vérifications ci-dessus avant chaque commit.
- Ne fais **jamais** de `git push --force`, de réécriture d'historique ou de suppression de branche sans que je le demande explicitement.
- Ne commite jamais `node_modules/`, de fichier temporaire de validation, ni de secret.
- Push seulement quand je te le demande.
- Tiens `README.md` à jour quand une fonctionnalité est ajoutée ou modifiée.

### Activer GitHub Pages

Après le premier push, dans le dépôt GitHub : **Settings → Pages → Build and deployment → Deploy from a branch**, branche `main`, dossier `/ (root)`, puis **Save**.

Si la CLI `gh` est installée et connectée, et seulement si je le demande, tu peux l'activer ainsi :

```
gh api -X POST "repos/<pseudo>/<dépôt>/pages" -f "source[branch]=main" -f "source[path]=/"
```

Le site est ensuite en ligne sur `https://<pseudo>.github.io/<dépôt>/`, en général après une à deux minutes. Pour suivre le déploiement : onglet **Actions** du dépôt, ou `gh run list`.
