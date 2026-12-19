# 🎸 Six Cordes

**Apprendre le manche de la guitare, une petite leçon à la fois.**

Six Cordes est une application web gratuite, dans l'esprit de Duolingo, pour apprendre la guitare. Tu y mémorises les notes du manche, tu entraînes ton oreille, tu visualises les gammes et tu travailles les accords. Elle s'utilise sur téléphone comme sur ordinateur, s'installe comme une application et fonctionne hors ligne.

👉 **Démo : <https://jujusgrtn.github.io/six-cordes/>**

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Utilisation](#utilisation)
- [Installation et mode hors ligne](#installation-et-mode-hors-ligne)
- [Lancer le projet en local](#lancer-le-projet-en-local)
- [Publier sur GitHub Pages](#publier-sur-github-pages)
- [Technique](#technique)
- [Structure du projet](#structure-du-projet)
- [Qualité : W3C et accessibilité](#qualité--w3c-et-accessibilité)
- [Pistes d'évolution](#pistes-dévolution)

---

## Fonctionnalités

### 📚 Apprendre : le parcours

Un chemin de **42 leçons réparties en 11 unités**. Chaque leçon se débloque quand la précédente est terminée.

| Unité | Contenu |
| --- | --- |
| 1 | Les cordes à vide (Mi La Ré Sol Si Mi) |
| 2 à 7 | Chaque corde, de la case 0 à la case 12 |
| 8 | Tout le manche : cordes graves, cordes aiguës, puis le manche entier |
| 9 | Haut du manche : les cases 12 à 15, puis tout le manche de 0 à 15 |
| 10 | Repères avancés : toutes les positions d'une note, octaves, intervalles et degrés |
| 11 | Expert : tout le manche sans numéros de cases, puis sans aucun repère, puis contre la montre |

Les questions, sur un manche vu de dessus :

- **« Quelle est cette note ? »** : une case est mise en évidence, tu choisis la bonne note parmi 4 propositions, ou parmi les 12 notes dans les leçons avancées.
- **« Touche la bonne case »** : tu touches directement sur le manche l'endroit où se trouve la note demandée.
- **« Touche tous les Sol »** : tu sélectionnes toutes les positions d'une note dans une plage de cases (un toucher ajoute, un second retire). À la correction, les bonnes positions sont en vert, les erreurs en rouge et les oubliées en pointillés.
- **Octaves** : une case est marquée, tu touches la même note une octave plus haut.
- **Intervalles sur le manche** : une fondamentale est marquée, tu touches la tierce, la quarte, la quinte ou l'octave demandée.
- **Degrés** : « Quelle est la tierce majeure de Ré ? ». La réponse est affichée avec la bonne orthographe (Fa♯, et non Sol♭).

Les leçons expertes masquent les numéros de cases, puis les noms des cordes. La leçon « Contre-la-montre » donne 6 secondes par question : à zéro, la question compte comme fausse et elle est reposée.

Côté jeu :

- **XP** : 10 par leçon, +5 si tu ne fais aucune faute, +5 en contre-la-montre si tu réponds toujours à temps.
- **Étoiles** : 1 à 3 selon ta précision au premier essai.
- **Série de jours** 🔥 et **objectif quotidien** réglable.
- **Révision automatique** : les questions ratées sont reposées en fin de leçon.
- **Entraînement libre** : tu choisis les cordes, les cases et le type de question.

### ⏩ Guitaristes confirmés : sauter les parties simples

- **Test de niveau** : au premier lancement, une carte « Tu joues déjà de la guitare ? » te propose « Je débute » ou « Test de niveau ». Le test commence à l'unité « Corde de La ». Il passe à l'unité suivante après 4 bonnes réponses d'affilée et s'arrête après 2 erreurs dans une même unité. Toutes les unités réussies sont débloquées, et l'application t'indique où commencer. Tu peux le refaire depuis le Profil.
- **Test de passage** : sur chaque unité verrouillée, le bouton « Passer à cette unité » lance 12 questions tirées de l'unité visée et des unités précédentes non terminées. Tu as **3 vies** : chaque erreur en coûte une, et la question n'est pas reposée. Si tu réussis, les leçons précédentes sont validées et tu gagnes 20 XP. Sinon, tu peux réessayer quand tu veux.
- Une leçon passée par un test affiche une coche sans étoile. Tu peux la rejouer pour gagner des étoiles.

### 👂 Oreille

Quatre séries de leçons à l'écoute. Chaque série se débloque indépendamment des autres.

- **Notes** : un Do de référence est joué, puis tu reconnais la note qui suit. On commence par Do, Mi et Sol, puis les notes naturelles, puis les 12 notes.
- **Intervalles** : tierces, quartes, quintes, sixtes, octave, puis tous les intervalles. Les notes sont jouées l'une après l'autre, ou en même temps dans la dernière leçon.
- **Accords** : majeur ou mineur, diminué et augmenté, septièmes, accords suspendus.
- **Oreille experte** : intervalles descendants, septièmes et neuvièmes (9, add9, 7sus4), renversements d'accords majeurs et mineurs, et mélodies de 3 notes à retrouver parmi 4 propositions.

Dans chaque série, le bouton « Passer cette unité » lance un test de passage (12 questions, 3 vies). Si tu le réussis, toutes les leçons de la série sont débloquées.

Pour réécouter, utilise le bouton « Réécouter » ou la touche **R**. Après chaque réponse, la solution s'affiche avec ses notes (par exemple « Tierce mineure : Si → Ré »).

### 🎼 Gammes

- **12 gammes et modes** : majeure, mineure naturelle, harmonique et mélodique, pentatoniques majeure et mineure, blues, et les modes dorien, phrygien, lydien, mixolydien et locrien.
- **Affichage sur tout le manche** ou **position par position** : 5 positions du système **CAGED**, qui correspondent aux 5 boîtes classiques pour les pentatoniques.
- **Étiquettes** au choix : noms de notes ou intervalles (1, ♭3, 5…).
- **Écoute** de la gamme ou de la position, et de n'importe quelle case touchée.
- Les notes sont orthographiées correctement selon la tonalité (Si♭, Mi♭… et non La♯, Ré♯).

### 🎹 Accords

- **Trouver** : 17 types d'accords (majeur, mineur, 7, maj7, m7, m7♭5, dim, dim7, aug, sus2, sus4, 7sus4, 6, m6, add9, 9, power chord). Pour chacun, des doigtés jouables sont calculés automatiquement et affichés en diagrammes, et un clic sur un doigté le joue.
- **Identifier** : tu poses une note par corde sur le manche, et l'application nomme l'accord, renversements compris (Do/Mi…), avec les autres lectures possibles.
- **Suites** : 8 suites d'accords classiques (pop I–V–vi–IV, années 50, jazz ii–V–I, blues 12 mesures, canon de Pachelbel, rock, mineur, cadence andalouse), dans les 12 tonalités, avec les degrés en chiffres romains et les doigtés. Un **accompagnement rythmique** joue la suite, tempo réglable de 50 à 160 BPM, en boucle ou non.

### 👤 Profil

- Statistiques : série, XP total, XP du jour, leçons terminées.
- Réglages : notation **Do Ré Mi** ou **C D E**, son, objectif quotidien.
- Bouton « Refaire le test de niveau ».
- État du mode hors ligne et bouton d'installation.
- Réinitialisation de la progression.

---

## Utilisation

| Action | Souris / tactile | Clavier |
| --- | --- | --- |
| Choisir une réponse | Toucher la réponse | Touches `1` à `9` |
| Toucher une case du manche | Toucher la case | `Tab` puis `Entrée` |
| Vérifier / Continuer | Bouton en bas de l'écran | `Entrée` |
| Réécouter (oreille) | Bouton « Réécouter » | `R` |
| Couper ou rétablir le son | Bouton haut-parleur, dans la barre du haut ou en haut d'une leçon | `M` (sauf dans un champ de formulaire) |

Le son se coupe en un geste depuis n'importe quel écran. Le réglage est conservé et il coupe aussi l'accompagnement des suites d'accords.

La progression est enregistrée **dans le navigateur** (`localStorage`), sans compte ni serveur. Si tu changes d'appareil ou de navigateur, ou si tu effaces les données du site, ta progression repart de zéro.

---

## Installation et mode hors ligne

Six Cordes est une **PWA** (Progressive Web App) :

- **Hors ligne** : à la première visite, tous les fichiers sont mis en cache. Ensuite, l'application fonctionne sans connexion, leçons, gammes, accords et sons compris. Un badge « Hors ligne » s'affiche en haut quand le réseau est coupé.
- **Installation** :
  - Android, Chrome ou Edge : bouton **« Installer l'application »** dans le Profil, ou menu du navigateur → « Installer ».
  - iPhone ou iPad : dans Safari, bouton **Partager** puis **« Sur l'écran d'accueil »**.
- **Mises à jour** : quand tu es en ligne, le réseau est prioritaire. Tu obtiens donc toujours la dernière version publiée, et le cache sert de secours hors ligne.

---

## Lancer le projet en local

Aucune installation n'est nécessaire. Comme l'application utilise des modules JavaScript, il faut un petit serveur local (ouvrir `index.html` directement ne fonctionne pas) :

```bash
python3 -m http.server 8000
```

Puis ouvre <http://localhost:8000>.

Tu peux aussi utiliser l'extension VS Code **Live Server** : clic droit sur `index.html`, puis « Open with Live Server ».

> Le mode hors ligne fonctionne aussi sur `localhost`. Pendant le développement, si une modification ne s'affiche pas, fais un rechargement forcé (`Ctrl` + `Maj` + `R`) ou coche « Update on reload » dans DevTools → Application → Service workers.

---

## Publier sur GitHub Pages

1. Crée un dépôt sur GitHub, puis pousse le projet à la racine de la branche `main`.
2. Dans le dépôt, va dans **Settings → Pages → Build and deployment**.
3. Choisis **Deploy from a branch**, la branche `main` et le dossier `/ (root)`, puis clique sur **Save**.
4. Après une à deux minutes, le site est en ligne sur `https://<pseudo>.github.io/<dépôt>/`.

Le site n'utilise que des chemins relatifs et une navigation par `#`. Il fonctionne donc dans un sous-dossier sans aucune configuration. Le fichier `.nojekyll` désactive le traitement Jekyll de GitHub.

---

## Technique

- **HTML, CSS et JavaScript natifs** (modules ES) : aucun framework, aucune dépendance, aucune étape de build.
- **Mobile first et responsive** :
  - barre d'onglets en bas sur mobile, menu latéral sur ordinateur ;
  - manche **vertical** quand son conteneur fait moins de 560 px, **horizontal** au-delà ;
  - thème sombre automatique (`prefers-color-scheme`).
- **Manche en SVG** généré à la volée. L'écart entre les cases diminue vers les aigus, comme sur une vraie guitare.
- **Son synthétisé** avec Web Audio (algorithme Karplus-Strong de corde pincée) : aucun fichier audio. L'accompagnement utilise un ordonnanceur calé sur l'horloge audio.
- **Théorie musicale calculée** (`js/theory.js`) :
  - orthographe des notes par degré (lettres consécutives) ;
  - recherche de doigtés par exploration de toutes les combinaisons jouables : fondamentale à la basse, cordes jouées contiguës, 4 doigts au plus (barré compris), écart de 4 cases au plus ;
  - identification d'accords avec renversements, quinte omise tolérée sur les accords de 4 sons ;
  - positions CAGED : fenêtres de 4 cases (+1 en extension) placées par rapport à la tonique.
- **Service worker** (`sw.js`) : mise en cache de tous les fichiers à l'installation, puis stratégie *network first* avec repli sur le cache.

---

## Structure du projet

```
.
├── index.html             Page unique : barre du haut, navigation, zone principale
├── manifest.webmanifest   Manifeste PWA (nom, icônes, couleurs)
├── sw.js                  Service worker (mode hors ligne)
├── favicon.svg
├── icons/                 Icônes de l'application (192, 512, maskable, Apple)
├── .nojekyll              Désactive Jekyll sur GitHub Pages
├── css/
│   └── style.css          Tous les styles (mobile first, thème sombre)
├── js/
│   ├── app.js             Routeur et vues
│   ├── theory.js          Notes, gammes, positions CAGED, accords, doigtés, suites
│   ├── fretboard.js       Rendu SVG du manche et des diagrammes d'accords
│   ├── lessons.js         Parcours, exercices d'oreille, génération des questions
│   ├── store.js           Progression et réglages (localStorage)
│   └── audio.js           Son de corde pincée et accompagnement
├── CLAUDE.md              Consignes pour Claude Code
└── README.md
```

---

## Qualité : W3C et accessibilité

- **HTML, CSS et SVG validés** avec le Nu Html Checker du W3C : 0 erreur et 0 avertissement, y compris sur le HTML généré par chaque écran. Pour revalider (Java requis) :

  ```bash
  npx --yes -p vnu-jar vnu --also-check-css --also-check-svg index.html favicon.svg
  npx --yes -p vnu-jar vnu --css css/style.css
  ```

  Sans Java, utilise <https://validator.w3.org/nu/>.

- **Accessibilité** :
  - navigation complète au clavier, lien d'évitement et focus visible ;
  - cases du manche annoncées aux lecteurs d'écran (« Corde 5 (La), case 3 ») ;
  - retours de réponse et vies restantes annoncés (`aria-live`) ;
  - compte à rebours silencieux pour les lecteurs d'écran, avec une seule annonce à 3 secondes ;
  - animations désactivées si `prefers-reduced-motion` est activé (le compte à rebours n'affiche alors que les secondes) ;
  - contrastes adaptés en thème clair et sombre.

---

## Pistes d'évolution

- Mode gaucher (manche inversé)
- Autres accordages : Drop D, Open G, DADGAD, accordage personnalisé
- Quiz d'accords à partir d'un diagramme
- Accordeur utilisant le micro
- Métronome
- Révisions ciblées sur les notes faibles, défis du jour
- Carte de maîtrise du manche, case par case
