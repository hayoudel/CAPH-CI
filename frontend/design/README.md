# Espace membres CAPH-CI — Documentation de référence du design

> **Objet** : documenter fidèlement le design **existant** de l'espace membres (`frontend/`) pour le reproduire à l'identique.
> Ce document ne propose aucune évolution graphique.
>
> **Sources** : code source de `frontend/src` (relevé le 17/12/2026) et rendu réel de la page de connexion sur `http://localhost:5174/connexion` (valeurs calculées vérifiées dans le navigateur).
> Les pages de l'espace connecté (`/espace/*`) n'ont **pas** pu être vérifiées visuellement (connexion requise) : leur description repose sur le code. Les points non vérifiés sont signalés par **(à confirmer)**.

---

## 1. Présentation

L'espace membres est l'application des organisations de personnes handicapées (OPH) adhérentes. Il regroupe :

- des **pages publiques** (accueil, adhésion, suivi de dossier, annuaire) ;
- des **pages d'authentification** (connexion, mot de passe oublié, activation) ;
- l'**espace connecté** (`/espace/*`) : tableau de bord, organisation, équipe, communications, actualités, projets, rapports, opportunités, événements, documents, cotisations, annuaire, compte.

Principe de design revendiqué dans le code : **charte CAPH-CI + accessibilité numérique** (contrastes ≥ 4,5:1 commentés dans `tokens.css`, cibles cliquables de 44 px, focus toujours visible, un seul élément décoratif : le filet tricolore).

## 2. Stack technique

| Élément | Valeur | Source |
|---|---|---|
| Framework | React 18.3 + TypeScript 5.9 | `frontend/package.json` |
| Build | Vite 6 | `frontend/vite.config.ts` |
| Routage | react-router-dom 6.28 | `src/App.tsx` |
| Données | @tanstack/react-query 5 | `src/main.tsx` |
| Styles | **CSS natif** avec variables CSS (pas de Tailwind, pas de SCSS, pas de CSS-in-JS) | `src/styles/*.css` |
| Polices | `@fontsource/montserrat` (600, 700) et `@fontsource/atkinson-hyperlegible` (400, 700) | `src/main.tsx` |
| Icônes | **Aucune bibliothèque**. Caractères Unicode (`←`, `✓`, `!`, `i`, `×`) et un seul SVG inline (croix de fermeture des modales) | `ui/BackLink.tsx`, `ui/Alert.tsx`, `ui/Modal.tsx` |
| Tests | Vitest + Testing Library + axe-core (accessibilité) | `package.json` |

Ordre d'import des feuilles de style (important pour les surcharges) — `src/main.tsx` :

```ts
import './styles/tokens.css';      // variables
import './styles/base.css';        // éléments HTML, focus, filet tricolore
import './styles/components.css';  // boutons, champs, cartes, modales…
import './styles/layout.css';      // structure : en-têtes, shell, grilles, responsive
```

> `components.css` redéfinit plusieurs classes plus bas dans le fichier (ex. `.panel`, `.grid-2`, `.card-grid`, `.badge`, `.facts`, `.form-actions`) : **c'est la dernière définition qui s'applique**. Les valeurs données ci-dessous sont les valeurs effectives.

## 3. Architecture de l'interface

| Layout | Fichier | Routes | Structure |
|---|---|---|---|
| `PublicLayout` | `src/layouts/PublicLayout.tsx` | `/`, `/adhesion*`, `/annuaire*` | En-tête orange foncé + filet tricolore + contenu centré + pied de page |
| `AuthLayout` | `src/layouts/AuthLayout.tsx` | `/connexion`, `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe`, `/activer-compte` | Deux volets : volet de marque (gauche) + formulaire (droite) |
| `AppShell` | `src/layouts/AppShell.tsx` | `/espace/*` (protégé par `RequireAuth`) | Barre latérale fixe + barre du compte + zone de contenu |

## 4. Identité visuelle et palette

Toutes les couleurs sont dans `src/styles/tokens.css` (`:root`).

> ⚠️ **Particularité de la charte actuelle** : malgré les commentaires « orange », le code a été modifié (commit « changement de charte ») :
> - `--orange` vaut **`#045923`** (un **vert foncé**), et non de l'orange ;
> - `--brand-deep` vaut **`#d15401`** (orange vif), **plus clair** que `--brand` (`#c25a0f`), alors que le commentaire annonce une teinte plus foncée.
>
> Reproduire **les valeurs**, pas les commentaires. Valeurs confirmées dans le navigateur.

### 4.1 Couleurs de la charte

| Variable | HEX | Rendu | Utilisation réelle |
|---|---|---|---|
| `--brand` | `#c25a0f` | orange brûlé | Boutons principaux, liens, **tous les titres h1–h4**, bordures des boutons secondaires, puces d'étape en cours, barre de progression, `accent-color` des cases |
| `--brand-deep` | `#d15401` | orange vif | **Fond de la barre latérale**, en-tête public, volet gauche de connexion, barre mobile, survol des boutons principaux, puce « chip » active, texte des badges par défaut |
| `--orange` | `#045923` | **vert foncé** | Bulle de notification du menu (`.nav__badge`), bordure du badge orange, bordure de l'étape courante du formulaire d'adhésion, bordure de `.demo-tag` |
| `--flag-orange` | `#f77f00` | orange drapeau | Tiers gauche du filet tricolore ; bordure de `.suivi-etat--alerte` |
| `--green` | `#008b3d` | vert drapeau | Tiers droit du filet tricolore ; **liseré gauche de l'élément de menu actif** ; bordure de `.badge--green` |
| `--yellow` | `#ffd600` | jaune | Lien d'évitement ; contour de focus sur fond foncé |

### 4.2 Fonds, textes, bordures

| Variable | HEX | Utilisation |
|---|---|---|
| `--paper` | `#ffffff` | Fond général, fond des cartes et champs |
| `--paper-2` | `#f8f5f2` | Fonds secondaires : pied de page, hero, en-têtes de tableau, `.panel--soft`, fichiers, `.code-box` |
| `--ink` | `#1a1a1a` | Texte principal |
| `--ink-2` | `#51483f` | Texte secondaire : `.muted`, méta, aides, intertitres de page |
| `--line` | `#ddd5ce` | Bordures de cartes, séparateurs de listes, tableaux |
| `--field-line` | `#7a6f66` | Bordure des champs (2 px), puces d'étape à venir, zone de dépôt |

### 4.3 Couleurs d'état

| État | Texte / bordure | Fond | Variables |
|---|---|---|---|
| Erreur | `#b42318` | `#fdeeec` | `--danger`, `--danger-bg` |
| Succès | `#0b6b3a` | `#e8f5ed` | `--success`, `--success-bg` |
| Information | `#c25a0f` (bordure) | `#f8f1ea` | `--brand`, `--info-bg` |
| Alerte (suivi) | `#f77f00` (bordure) | `#fff4e5` | `.suivi-etat--alerte` |
| Focus | `#8a3500` | — | `--focus` (`--focus-on-dark` : `#ffd600`) |

### 4.4 Couleurs codées en dur (hors variables)

| Valeur | Où | Fichier |
|---|---|---|
| `#fff` | texte sur fonds foncés, fonds de cartes et champs | partout |
| `rgb(255 255 255 / 0.1)` | survol d'un lien de menu | `layout.css` `.nav a:hover` |
| `rgb(255 255 255 / 0.14)` | fond de l'élément de menu actif | `layout.css` |
| `rgb(255 255 255 / 0.2)` | filet au-dessus du pied de la barre latérale | `layout.css` |
| `rgb(255 255 255 / 0.12)` | survol des boutons ghost/secondaire sur fond foncé | `components.css` |
| `rgb(0 0 0 / 0.5)` | voile derrière le menu mobile | `layout.css` |
| `rgb(30 15 5 / 0.5)` | voile des modales | `components.css` |
| `#fff1e6` / `#7a3300` | fond / texte de `.badge--orange` | `components.css` |
| `#fff8f1` / `#7a3300` | fond / texte de `.demo-tag` | `components.css` |
| `#1a1a1a` | texte de la bulle de notification | `components.css` |
| `#e5e7eb` | repli de bordure de `.shell__account` (n'est pas utilisé : `--line` existe) | `layout.css` |

### 4.5 Dégradé unique : le filet tricolore

```css
/* base.css */
.tricolor { display: block; height: 6px;
  background: linear-gradient(90deg, var(--flag-orange) 0 33.33%, var(--paper) 33.33% 66.66%, var(--green) 66.66% 100%); }
```
Placé sous le logo dans la barre latérale, sous l'en-tête public, et en bas du volet gauche de connexion. **Seul élément décoratif** (commentaire du code).

## 5. Typographie

| Rôle | Police | Graisses chargées | Variable |
|---|---|---|---|
| Titres | **Montserrat**, Arial, sans-serif | 600, 700 | `--font-title` |
| Texte courant | **Atkinson Hyperlegible**, Arial, sans-serif | 400, 700 | `--font-body` |
| Menus, boutons, badges, en-têtes de tableau | **Arial**, Helvetica, sans-serif (Bold) | système | `--font-ui` |

| Élément | Taille | Graisse | Interligne | Couleur |
|---|---|---|---|---|
| `h1` | `clamp(1.75rem, 1.3rem + 1.6vw, 2.375rem)` = 28 → 38 px (37,18 px mesuré à 800 px de large) | 700 | 1.2 | `--brand` |
| `h2` | `clamp(1.3125rem, 1.1rem + 0.8vw, 1.75rem)` = 21 → 28 px | 600 | 1.2 | `--brand` |
| `h3` / `.panel__title` | 1.1875rem (19 px) | 600 | 1.2 | `--brand` |
| `.panel h3` | 1.125rem (18 px) | 600 | — | `--brand` |
| Titre de carte en liste (`.stack-list .panel__title`) | 1.0625rem (17 px) | 600 | 1.3 | `--brand` |
| Titre de carte projet | 1rem | 600 | 1.3 | `--brand` |
| Texte courant | 1rem (16 px) | 400 | 1.5 (`--leading`) | `--ink` |
| Menus / boutons | 0.9375rem (15 px) | 700 | 1.2 | selon variante |
| Petits textes (`small`, `.caption`, méta) | 0.875rem (14 px) | 400 | — | `--ink-2` |
| Badges | 0.8125rem (13 px) | 700 | — | selon variante |
| Libellés de champs | 1rem | 700 | — | `--ink` |

Règles communes (`base.css`) :

```css
h1, h2, h3, h4 { font-family: var(--font-title); color: var(--brand); margin: 0 0 var(--space-4); line-height: 1.2; text-wrap: balance; }
p { margin: 0 0 var(--space-4); max-width: var(--measure); } /* 68ch */
a { color: var(--brand); text-underline-offset: 0.2em; text-decoration-thickness: 0.08em; }
a:hover { color: var(--brand-deep); text-decoration-thickness: 0.14em; }
```

Alignement : tout le texte est aligné à gauche, sauf le bloc de marque de la barre latérale, `.center` et les étapes du suivi (centrés).

## 6. Layout et espacements

### 6.1 Échelle d'espacement (`tokens.css`)

| Variable | Valeur | px |
|---|---|---|
| `--space-1` | 0.25rem | 4 |
| `--space-2` | 0.5rem | 8 |
| `--space-3` | 0.75rem | 12 |
| `--space-4` | 1rem | 16 |
| `--space-5` | 1.5rem | 24 |
| `--space-6` | 2rem | 32 |
| `--space-7` | 3rem | 48 |
| `--space-8` | 4.5rem | 72 |
| `--radius` | 6px | rayon par défaut |
| `--target` | 2.75rem | 44 px, hauteur mini de tout élément cliquable |
| `--measure` | 68ch | largeur maxi des paragraphes |

### 6.2 Structure de l'espace connecté (`.shell`, `layout.css`)

```
┌──────────────┬───────────────────────────────────────────────┐
│              │ .shell__account (barre du compte, fond blanc) │
│ .shell__side │───────────────────────────────────────────────│
│  17rem       │ .shell__content                               │
│  sticky      │   ← Retour (BackLink)                         │
│  100vh       │   <h1> + intro (.page-head)                   │
│  orange vif  │   contenu de la page                          │
└──────────────┴───────────────────────────────────────────────┘
```

```css
.shell { min-height: 100vh; display: grid; grid-template-columns: 17rem minmax(0, 1fr);
  grid-template-rows: auto 1fr; grid-template-areas: 'side top' 'side main'; }
.shell__main { grid-area: main; background: var(--paper); min-width: 0; }
.shell__content { max-width: none; width: 100%; padding: var(--space-6) var(--space-6) var(--space-8); } /* 32px 32px 72px */
```

- La zone de contenu occupe **toute la largeur restante** (pas de largeur maxi).
- `.shell__top` (barre mobile) est masquée sur desktop.

### 6.3 Pages publiques et d'authentification

| Classe | Valeurs |
|---|---|
| `.container` | `max-width: 80rem; margin: 0 auto; padding: 32px 24px` |
| `.container--narrow` | `max-width: 44rem` |
| `.container--wide` | `max-width: 54rem` |
| `.auth` | grille 2 colonnes `5fr / 6fr`, `min-height: 100vh` |
| `.auth__aside` | fond `--brand-deep`, texte blanc, colonne flex `space-between`, padding 32 px |
| `.auth__panel` | `max-width: 28rem`, centré (`margin: auto`) |

### 6.4 Grilles utilitaires

| Classe | Définition effective |
|---|---|
| `.grid-2` | `grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr))` |
| `.card-grid` | `grid; gap: 12px; repeat(auto-fill, minmax(min(100%, 16rem), 1fr))` |
| `.form-grid` | `grid; gap: 0 24px; repeat(auto-fit, minmax(17rem, 1fr)); align-items: start` |
| `.filters` | `grid; gap: 0 16px; repeat(auto-fit, minmax(14rem, 1fr)); align-items: end` |
| `.stack > * + *` | `margin-top: 16px` |
| `.stack-list` | liste sans puces, `grid; gap: 12px` |
| `.row` | `flex; wrap; gap: 12px; align-items: center` (`.row--end` : aligné à droite) |
| `.facts` | `grid; gap: 8px 24px; repeat(auto-fit, minmax(14rem, 1fr))` ; `dt` 14 px `--ink-2`, `dd` gras |
| `.dl` | `grid; colonnes minmax(9rem, 14rem) 1fr; gap: 8px 24px` ; `dt` gras |

## 7. Barre latérale et navigation

Fichier : `src/layouts/AppShell.tsx`, styles `layout.css` et `components.css`.

**Ordre vertical** :
1. **Logo** `.shell__brand` : `/logo.png`, largeur 9rem (144 px), centré, padding 16 px.
2. **Filet tricolore** (6 px).
3. **Menu** `<nav><ul class="nav">` : marge haute 16 px, padding latéral 12 px, écart 4 px entre les liens.
4. Espace flexible (`.shell__spacer`).
5. **Pied** `.shell__side-foot` : filet blanc 20 % en haut, padding 16 px, texte 14 px : **nom en gras**, rôle (opacité 0,9), bouton « Se déconnecter » (secondaire, pleine largeur, variante sur fond foncé).

**Liens du menu** (texte seul, **aucune icône**) :

```css
.nav a { display: flex; align-items: center; gap: 0.5rem; min-height: 44px; padding: 0.5rem 0.9rem;
  border-radius: 6px; color: #fff; text-decoration: none; font-family: Arial; font-weight: 700; font-size: 15px;
  border-left: 5px solid transparent; }
.nav a:hover { background: rgb(255 255 255 / 0.1); }
.nav a[aria-current='page'] { background: rgb(255 255 255 / 0.14); border-left-color: var(--green); }
```

**Bulle de non-lus** (élément « Communications ») : alignée à droite (`margin-left: auto`), 24 px de haut, mini 24 px de large, `border-radius: 999px`, fond `--orange` (`#045923`), texte `#1a1a1a` 13 px gras ; au-delà de 99 : « 99+ ».

**Entrées** (`NAV`, dans l'ordre ; masquées selon les droits) :

| Libellé | Route | Droit |
|---|---|---|
| Tableau de bord | `/espace` | — |
| Mon organisation | `/espace/organisation` | `oph` |
| Mon équipe | `/espace/equipe` | `oph` |
| Communications (+ bulle) | `/espace/communications` | — |
| Mes actualités | `/espace/actualites` | `redaction` |
| Projets | `/espace/projets` | `propositions` |
| Rapports | `/espace/rapports` | `rapports` |
| Opportunités | `/espace/opportunites` | — |
| Événements | `/espace/evenements` | — |
| Documents | `/espace/documents` | — |
| Cotisations | `/espace/cotisations` | `cotisations` |
| Annuaire public | `/espace/annuaire` | `oph` |
| Mon compte | `/espace/compte` | — |

## 8. En-têtes et barres supérieures

### 8.1 Barre du compte (`.shell__account`, desktop et mobile)
En haut de la zone principale de chaque page connectée :
- fond `#fff`, filet bas 1 px `--line`, padding `12px 32px` ;
- à gauche (`margin-right: auto`) : **Prénoms Nom** (gras) ` · ` rôle (`--ink-2`), 14 px ;
- à droite : lien « Mon compte » (`btn btn--ghost btn--sm`) et bouton « Se déconnecter » (`btn--secondary btn--sm`).
- ≤ 40rem : padding `8px 16px`, le rôle est masqué.

### 8.2 Barre mobile (`.shell__top`, ≤ 62rem uniquement)
Fond `--brand-deep`, padding `8px 16px`, `position: sticky; top: 0; z-index: 20` ; logo hauteur 2.75rem à gauche ; bouton ghost « Menu » / « Fermer » à droite.

### 8.3 En-tête public (`.site-header`)
Fond `--brand-deep`, texte blanc ; barre `max-width: 80rem`, padding `12px 24px`, flex `space-between` ; à gauche logo 3.5rem de haut + « CAPH-CI » (Montserrat 700) avec sous-titre « Espace numérique des organisations » (0.9rem, opacité 0,92) ; à droite bouton secondaire (sur fond foncé) « Se connecter » ou « Mon espace ». Filet tricolore dessous.

### 8.4 En-tête de page (`.page-head`)
`<h1>` puis paragraphe d'introduction `--ink-2`, `max-width: 60ch`, marge haute 8 px ; marge sous le bloc 24 px.
Variante `.page-head--actions` : flex `space-between`, bouton d'action à droite (pleine largeur ≤ 40rem).

### 8.5 Lien « Retour » (`.back-link`, `ui/BackLink.tsx`)
Affiché en haut de chaque page connectée : flèche `←` (1.25em) + « Retour », gras, `--brand`, hauteur mini 44 px ; survol `--brand-deep` souligné.

## 9. Cartes et conteneurs

| Composant | Fond | Bordure | Rayon | Ombre | Padding |
|---|---|---|---|---|---|
| `.panel` | `#fff` | 1px `--line` | 6px | aucune | **16 px** (valeur effective) |
| `.panel--soft` | `--paper-2` | transparente | 6px | aucune | 16 px |
| Carte en liste (`.stack-list > li > .panel`) | `#fff` | 1px `--line` | 6px | aucune | `12px 16px`, texte 15 px |
| `.project-card` (`.panel`) | `#fff` | 1px `--line` | 6px | aucune | 12 px, colonne flex gap 4 px |
| `.modal__box` | `#fff` | — | **0.75rem** | `0 12px 40px rgb(0 0 0 / 0.3)` | corps 24 px |
| `.alert` | selon état | **2px** couleur d'état | 6px | aucune | 16 px |
| `.confirm` | `--danger-bg` | 2px `--danger` | 6px | aucune | 16 px |
| `.suivi-etat` | `--info-bg` | gauche 4px `--brand` | 6px | aucune | `12px 16px` |
| `.doc-file` | `--paper-2` | — | 6px | — | `8px 12px` |
| `.code-box` | `--paper-2` | 1px `--line` | 6px | — | 12 px, police monospace |

> **Aucune ombre portée** dans l'interface, sauf les modales. Le survol d'une carte cliquable (`.card-link:hover .panel`) passe la bordure en `--brand`.

**Organisation d'une carte de liste** : titre (`.panel__title`, lien éventuel en couleur héritée) → ligne de méta (`.item__meta`, 14 px `--ink-2`) → paragraphe → badges / actions (`.row`, `.form-actions`).

**Carte projet** (`ProjectsPage`) : titre 16 px → méta 13 px → résumé 14 px tronqué à **2 lignes** (`-webkit-line-clamp: 2`) → pied flex `space-between` (badge + bouton `btn--sm`).

**Listes simples** (`.plain-list`) : éléments séparés par un filet 1 px `--line`, padding vertical 12 px (pas de filet ni de padding haut sur le premier).

## 10. Boutons et composants interactifs

### 10.1 Boutons (`ui/Button.tsx`, `components.css`)

```css
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 44px; padding: 0.6rem 1.25rem; border: 2px solid transparent; border-radius: 6px;
  font-family: Arial; font-weight: 700; font-size: 15px; line-height: 1.2;
  transition: background-color .15s, border-color .15s, color .15s; }
```

| Variante | Fond | Texte | Bordure | Survol |
|---|---|---|---|---|
| `primary` (défaut) | `--brand` | `#fff` | transparente | fond `--brand-deep` |
| `secondary` | `#fff` | `--brand` | 2px `--brand` | fond `--info-bg`, texte `--brand-deep` |
| `ghost` | transparent | `--brand` | — | fond `--info-bg` |
| `danger` | `--danger` | `#fff` | — | — |
| `.btn--sm` | — | 14 px | — | hauteur mini 2.25rem, padding `0.25rem 0.75rem` |
| `.btn--block` / prop `block` | largeur 100 % | | | |
| Sur fond foncé (`.on-dark`) | ghost : texte blanc ; secondary : transparent, texte et bordure blancs | | | fond blanc 12 % |
| Désactivé | opacité 0,65, curseur `not-allowed` | | | |
| Chargement (`loading`) | spinner (`.spinner`, 1.1em, bordure 3px, rotation 0.8 s) avant le libellé | | | |

Autres : `.link-btn` / `.linklike` (bouton d'apparence lien, gras souligné `--brand`), `.chip` (filtre en pastille : hauteur 44 px, `border-radius: 999px`, bordure `--line`, Arial gras 14 px ; actif `aria-pressed="true"` : fond et bordure `--brand-deep`, texte blanc).

### 10.2 Champs (`ui/Field.tsx`)

| Élément | Style |
|---|---|
| `.field` | grille, gap 8 px, marge basse 24 px |
| `.field__label` | gras 16 px ; astérisque requis `--danger` |
| `.field__hint` | 14 px `--ink-2` |
| `.field__error` | 14 px gras `--danger`, précédé d'une pastille ronde 20 px rouge contenant « ! » blanc |
| `.input` | largeur 100 %, hauteur mini **3rem (48 px)**, padding `0.6rem 0.9rem`, fond blanc, **bordure 2px `--field-line`**, rayon 6px ; survol : bordure `--ink` ; focus : contour 3px `--focus` + bordure `--focus` ; invalide : bordure `--danger` + fond `--danger-bg` |
| `.select` | `.input` + `appearance: auto` (flèche native) |
| `.textarea` | hauteur mini 9rem, redimensionnable verticalement |
| `.input-group__toggle` | bouton « Afficher » dans le champ mot de passe, aligné à droite, Arial gras 14 px `--brand` |
| `.check` | case 1.5rem (24 px), `accent-color: --brand`, gap 12 px, hauteur mini 44 px |
| `.check-grid` | grille `repeat(auto-fill, minmax(16rem, 1fr))` |
| `.file-input` | bordure **2px pointillée** `--field-line`, padding 8 px, 14 px |
| `.counter` | compteur de caractères 14 px `--ink-2` ; dépassement `--danger` gras |

### 10.3 Badges

```css
.badge { display: inline-block; padding: 0 0.5rem; border-radius: 999px; font-family: Arial;
  font-size: 0.8125rem; font-weight: 700; background: var(--info-bg); color: var(--brand-deep); border: 1px solid var(--line); }
```

| Classe | Fond | Texte | Bordure | Usage (`lib/format.ts`) |
|---|---|---|---|---|
| `.badge` | `#f8f1ea` | `#d15401` | `--line` | défaut |
| `.badge--green` | `#e8f5ed` | `#0b6b3a` | `#008b3d` | validé / publié |
| `.badge--orange` | `#fff1e6` | `#7a3300` | `#045923` | refusé, à compléter, non lu |
| `.badge--grey` | `#f8f5f2` | `#51483f` | `--line` | brouillon, en attente |
| `.demo-tag` | `#fff8f1` | `#7a3300` | 1px **pointillé** `#045923` | donnée de démonstration |

### 10.4 Alertes (`ui/Alert.tsx`, `ui/Flash.tsx`)
Flex, gap 12 px, padding 16 px, bordure 2px, rayon 6px, marge basse 24 px. Pastille ronde 24 px (texte blanc Arial gras) : `!` (erreur), `✓` (succès), `i` (info), sur la couleur d'état. Titre gras optionnel. `role="alert"` pour les erreurs, `role="status"` sinon. `Flash` = alerte de confirmation après une action.

### 10.5 Modales (`ui/Modal.tsx`)
Plein écran `z-index: 100`, voile `rgb(30 15 5 / 0.5)` ; boîte blanche `max-width: 38rem` (`--lg` : 46rem), rayon 0.75rem, ombre `0 12px 40px rgb(0 0 0 / 0.3)`, centrée verticalement (`margin: auto`, défilement interne). En-tête collant (`sticky`) : titre h2 19 px + bouton de fermeture rond 40 px (SVG croix 20 px, trait 2.2, `--ink-2` ; survol fond `--paper-2`), filet bas `--line`. Corps padding 24 px.
≤ 40rem : marges réduites, boutons d'actions empilés pleine largeur (ordre inversé).

### 10.6 Tableaux
`.table-wrap` (défilement horizontal) ; cellules padding 12 px, filet bas 1px `--line`, alignées en haut à gauche ; en-têtes Arial 14 px sur fond `--paper-2`.

### 10.7 Pagination (`ui/Pager.tsx`)
`.pager` : flex, gap 16 px, marge haute 24 px ; boutons secondaires « Précédent » / « Suivant » (désactivés aux bornes) avec l'indication de page entre les deux **(libellés exacts à confirmer dans `ui/Pager.tsx`)**.

### 10.8 États
| État | Rendu |
|---|---|
| Focus clavier | contour **3px `#8a3500`**, décalage 3px (2px sur champs/boutons spéciaux) ; sur fond foncé : `#ffd600` |
| Survol lien | `--brand-deep`, soulignement épaissi |
| Désactivé | opacité 0,65 |
| Chargement | `Spinner` + libellé (« Chargement de votre tableau de bord… », etc.) |
| Vide | `.empty` : texte `--ink-2` sans marge |

## 11. Icônes, images et illustrations

| Ressource | Fichier | Usage | Dimensions |
|---|---|---|---|
| Logo CAPH-CI | `frontend/public/logo.png` | barre latérale (9rem de large), barre mobile (2.75rem de haut), en-tête public (3.5rem de haut), volet de connexion (max 20rem de large), hero (max 22rem) | attributs `width/height` 120–320 selon l'emplacement |
| Favicon | `frontend/public/favicon.png` | onglet | — |
| Images de couverture | téléversées (`CoverEditor`) | actualités, organisation | ratio **16/9**, `object-fit: cover`, rayon 6px ; `.cover--small` max 22rem ; vide : bordure pointillée |

**Icônes** : aucune bibliothèque. Glyphes utilisés :

| Glyphe | Où |
|---|---|
| `←` | lien Retour |
| `!` / `✓` / `i` | pastilles d'alerte ; `!` aussi avant les erreurs de champ (pseudo-élément CSS) |
| SVG croix | fermeture des modales |
| `*` | champ obligatoire |

Aucune illustration. Le seul élément graphique décoratif est le filet tricolore.

## 12. Description des pages

> Toutes les pages connectées partagent : barre du compte → lien Retour → `.page-head` (h1 + intro) → contenu. Données chargées : `Spinner`, erreur : `Alert kind="error"`.

| Page | Route | Structure et composants |
|---|---|---|
| **Tableau de bord** (`pages/Dashboards.tsx`) | `/espace` | h1 « Bonjour {prénom} » ; `dl.facts` (N° d'adhérent, Adhésion) ; alertes d'erreur si adhésion non active ou action attendue ; grille `.grid-2` de `.panel` : « Communications non lues », « Rapports transmis », « Cotisation {année} », « Prochaines opportunités », « Prochains événements », « Mes propositions à la CAPH-CI ». Chaque panneau : titre, `.plain-list` (`.item__title` + `.item__meta`) ou `.empty`, lien bas `.panel__more` |
| **Mon organisation** (`org/OrganizationPage.tsx`) | `/espace/organisation` | Panneaux « Identité » (`dl`, badge gris) et « Coordonnées et activités » (`form-grid` : sigle, ville, adresse, domaine, téléphone, e-mail, présentation, responsable) ; `CoverEditor` ; `CheckGroup` ; `form-actions` |
| **Mon équipe** (`org/TeamPage.tsx`) | `/espace/equipe` | `page-head--actions` (bouton d'ajout) ; panneau « Personnes de l'équipe » (`.plain-list`) ; modale d'invitation (`form-grid` : prénoms, nom, e-mail, fonction, rôle) ; confirmation `.confirm` |
| **Communications** (`content/CommunicationsPage.tsx`) | `/espace/communications` (+ `/:id`) | Filtre « Afficher » ; `.stack-list` de `.panel` (titre, méta, badge orange « non lu ») ; `Pager`. Détail : h1, méta, `.prose`, `DownloadButton` « Télécharger la pièce jointe » |
| **Mes actualités** (`content/NewsPage.tsx`) | `/espace/actualites` (+ `/:id`) | Liste `MesPropositions` (chips de filtre, `ValidationBadge`, `ItemActions` Modifier/Supprimer) ; modale de création (titre, catégorie, domaine, résumé, contenu) ; détail : `ValidationAlert`, `CoverEditor`, `Attachments`, panneau « Modifier la proposition » |
| **Projets** (`projects/ProjectsPage.tsx`) | `/espace/projets` (+ `/:id`) | Chips + `.filters` ; `.card-grid` de `.project-card` ; formulaire long (nom, bénéficiaires, domaine, public, région, zone, dates, budget, état, documents) ; détail avec badges de validation |
| **Rapports** (`content/RapportsPage.tsx`) | `/espace/rapports` (+ `/:id`) | `page-head--actions` ; filtres État/Type ; `.stack-list` ; modale (type, titre, période, description) ; détail : panneau « Informations », « Modifier le rapport », `Attachments`, `DownloadButton` |
| **Opportunités** (`content/OpportunitiesPage.tsx`) | `/espace/opportunites` (+ `/:id`) | Recherche + filtre Type ; `.stack-list` avec badges orange/gris ; modale de proposition (titre, type, secteur, région, date limite, structure, e-mail, description, lien) ; détail `.prose` |
| **Événements** (`content/EvenementsPage.tsx`) | `/espace/evenements` | Filtres Période / Type ; `.stack-list` (badge gris) ; modale (titre, type, début, fin, case « Toute la journée », lieu, description) |
| **Documents** (`content/DocumentsPage.tsx`) | `/espace/documents` | `page-head--actions` ; recherche + catégorie ; `.stack-list` avec `DownloadButton` « Télécharger » ; modale de dépôt (titre, description, catégorie, visibilité, année, `.file-input`) |
| **Cotisations** (`content/CotisationsPage.tsx`) | `/espace/cotisations` | Panneau « Historique » : `.plain-list` (année, montant, état) ou `.empty` |
| **Annuaire public** (`org/VisibilityPage.tsx`) | `/espace/annuaire` | Panneau « Coordonnées publiées » : 3 `Checkbox` + `form-actions` |
| **Mon compte** (`org/AccountPage.tsx`) | `/espace/compte` | Panneaux « Mon profil » (`form-grid` : prénoms, nom, téléphone, fonction, e-mail) et « Changer mon mot de passe » |
| **Connexion** (`LoginPage.tsx`) | `/connexion` | Layout deux volets (vérifié) : volet gauche orange `#d15401`, logo centré, accroche « L'espace des organisations membres » (Montserrat 700, `--h2`, blanc, max 20ch) + paragraphe, filet tricolore en bas ; volet droit : `← Retour` · « Aller au site », h1 « Se connecter » (`#c25a0f`, 37 px), texte d'aide, champs e-mail et mot de passe (bouton « Afficher »), bouton principal pleine largeur, `.link-row` (« Mot de passe oublié ? » / « Pas encore membre ? »). Étape 2 : « Code de connexion » |
| **Accueil public** (`HomePage.tsx`) | `/` | `.hero` (fond `--paper-2`, grille 1.2fr / 0.8fr, logo à droite, `.hero__lead` 19 px) ; `.choices` de `.panel.choice` avec `LinkButton` |
| **Adhésion / Suivi** (`adhesion/*`) | `/adhesion*` | Assistant multi-étapes (`.stepper` ≥ 56rem, sinon `.stepper__summary`), `.wizard-nav` ; suivi : frise `.steps` (4 colonnes, puces rondes 36 px, trait de liaison 3 px), `.suivi-etat` |

## 13. Responsive

| Point de rupture | Effets (source) |
|---|---|
| **≤ 62rem (992 px)** — `layout.css` | Shell sur une colonne (`'top' 'main'`) ; barre mobile `.shell__top` visible ; barre latérale en **tiroir** fixe à gauche, largeur `min(19rem, 86vw)`, cachée (`translateX(-105%)`), ouverte via `data-open="true"` (transition `transform 0.2s`), voile `rgb(0 0 0 / .5)` `z-index: 25` ; fermeture : voile, Échap, changement de page ; contenu padding `24px 16px 48px` ; connexion : volet gauche réduit à une bande horizontale (logo 6rem, accroche masquée) ; hero sur une colonne |
| **≤ 40rem (640 px)** | Barre du compte compacte (rôle masqué) ; `.page-head__actions` et boutons pleine largeur ; `.form-actions .btn` pleine largeur ; `.dl` sur une colonne ; modales compactes ; frise de suivi verticale ; en-tête public replié |
| **≤ 30rem (480 px)** | Barre de recherche `.filters--search` sur une colonne |
| **≥ 56rem (896 px)** | Stepper d'adhésion horizontal visible |

Les grilles (`auto-fit` / `auto-fill` + `minmax`) passent naturellement de plusieurs colonnes à une seule, sans autre point de rupture.

## 14. Animations et effets

| Effet | Valeur |
|---|---|
| Boutons | transition couleurs 0.15s |
| Tiroir mobile | `transform 0.2s` |
| Spinner | `@keyframes spin` 0.8s linéaire infini |
| Réduction des animations | `prefers-reduced-motion: reduce` → durées 0.01ms (`base.css`) |

Pas d'autre animation (pas d'ombre au survol, pas de fondu des modales).

## 15. Variables CSS (copie exacte de `src/styles/tokens.css`)

```css
:root {
  color-scheme: light;
  --orange: #045923ff;
  --flag-orange: #f77f00;
  --green: #008b3d;
  --brand: #c25a0f;
  --brand-deep: #d15401ff;
  --yellow: #ffd600;
  --ink: #1a1a1a;
  --paper: #ffffff;
  --paper-2: #f8f5f2;
  --ink-2: #51483f;
  --line: #ddd5ce;
  --field-line: #7a6f66;
  --danger: #b42318;
  --danger-bg: #fdeeec;
  --success: #0b6b3a;
  --success-bg: #e8f5ed;
  --info-bg: #f8f1ea;
  --focus: #8a3500;
  --focus-on-dark: #ffd600;
  --font-title: 'Montserrat', Arial, sans-serif;
  --font-body: 'Atkinson Hyperlegible', Arial, sans-serif;
  --font-ui: Arial, Helvetica, sans-serif;
  --text-base: 1rem;
  --text-small: 0.875rem;
  --text-ui: 0.9375rem;
  --h1: clamp(1.75rem, 1.3rem + 1.6vw, 2.375rem);
  --h2: clamp(1.3125rem, 1.1rem + 0.8vw, 1.75rem);
  --h3: 1.1875rem;
  --leading: 1.5;
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem; --space-4: 1rem;
  --space-5: 1.5rem; --space-6: 2rem; --space-7: 3rem; --space-8: 4.5rem;
  --radius: 6px;
  --target: 2.75rem;
  --measure: 68ch;
}
```

## 16. Inventaire des composants réutilisables (`src/ui/`)

| Composant | Rôle | Classes |
|---|---|---|
| `Button`, `LinkButton` | bouton / lien-bouton ; props `variant` (`primary` par défaut, `secondary`, `ghost`, `danger`), `block`, `loading` | `.btn`, `.btn--*`, `.spinner` |
| `Alert` | message erreur / succès / info | `.alert`, `.alert--*` |
| `Flash` | confirmation après action (alerte focalisée) | `.alert` |
| `Field`, `Select`, `TextArea`, `PasswordField`, `Checkbox`, `CheckGroup` | champs de formulaire accessibles | `.field*`, `.input`, `.check`, `.check-grid`, `.fieldset` |
| `Modal` | fenêtre modale (`size` : défaut ou `lg`) | `.modal*` |
| `Pager` | pagination | `.pager` |
| `BackLink` | lien « ← Retour » | `.back-link` |
| `Spinner` | chargement | `.spinner` |
| `DownloadButton` | téléchargement authentifié (bouton secondaire par défaut) | `.btn` |
| `ConfirmDelete`, `ItemActions` | confirmation de suppression, actions Modifier / Supprimer (`btn--sm`) | `.confirm`, `.form-actions` |
| `Attachments`, `NewFilesPicker` | pièces jointes existantes / nouvelles | `.panel`, `.plain-list`, `.file-input`, `.file-list` |
| `CoverEditor` | image de couverture | `.cover`, `.cover--small` |
| `ValidationBadge`, `ValidationAlert` | état de validation d'une proposition | `.badge--*`, `.alert--*` |

Layouts : `PublicLayout`, `AuthLayout`, `AppShell`, `Footer` (`src/layouts/`).

## 17. Recommandations pour une reproduction fidèle

1. **Reprendre les quatre feuilles CSS telles quelles** (`tokens.css`, `base.css`, `components.css`, `layout.css`), dans cet ordre d'import : plusieurs classes sont redéfinies plus bas et l'ordre détermine le rendu.
2. **Ne pas « corriger » la palette** : `--orange` est vert (`#045923`) et `--brand-deep` est plus clair que `--brand`. C'est l'état actuel vérifié.
3. Charger **exactement** Montserrat 600/700 et Atkinson Hyperlegible 400/700 (`@fontsource`), et garder **Arial gras** pour menus, boutons et badges.
4. **Pas de bibliothèque d'icônes** : menus texte seul, glyphes Unicode et un seul SVG.
5. **Pas d'ombres** (sauf modales), rayon **6px** partout (0.75rem pour les modales), bordures 1px `--line` pour les cartes, **2px** pour champs, boutons et alertes.
6. Conserver les contraintes d'accessibilité : hauteur mini 44 px, focus 3px `#8a3500`, lien d'évitement jaune, `prefers-reduced-motion`.
7. Respecter les points de rupture **62rem / 40rem / 30rem / 56rem** et le comportement en tiroir de la barre latérale.
8. **À confirmer visuellement** (connexion requise) : rendu des pages `/espace/*`, libellés exacts de la pagination, aspect du tableau de bord avec données réelles.
