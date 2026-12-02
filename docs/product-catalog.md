# Be Graphix — Catalogue produits (kit réutilisable)

Objectif : capitaliser ce qu’on a développé une fois sur le portfolio, pour le **réutiliser / vendre** sur d’autres sites créatifs, sans tout reconstruire.

Ce document décrit :
- ce qui vaut le coup (produit)
- la manière de penser
- le contrat d’intégration
- où est le code aujourd’hui
- ce qu’il faudrait extraire pour un vrai package

---

## Comment penser un “produit”

Un module est un **produit** s’il coche au moins 3 critères :

1. **Problème client clair** (pas juste joli)
2. **Réutilisable** sans le design Be Graphix
3. **Différenciant** vs un template générique
4. **Documentable** (props + setup + limites)
5. **Dogfoodable** sur ton propre site

Ce qui n’est **pas** un produit : une page home, un footer, une police, un grain CSS.

---

## Tier A — Signature portfolio créatif

### 1. Lecteur vidéo brandable
- **Pourquoi** : les portfolios motion veulent un player à leur image, pas l’UI YouTube/Vimeo.
- **Pensée** : HTML5 first, contrôles custom, fullscreen WebKit iOS, fit portrait/landscape.
- **Code** : `components/VideoPlayer.tsx`
- **Contrat** : `src`, `poster?`, `title?`, `fit?: auto|cover|contain`
- **À packager** : thème (couleurs), i18n labels, analytics hooks (déjà branchés)
- **Prix indicatif module** : inclus dans offre portfolio / ou +300–600 €

### 2. Galerie + lightbox + loops lazy
- **Pourquoi** : case studies image/vidéo courtes, perf mobile.
- **Pensée** : grille responsive, détection portrait/ultrawide, preload hi-res, swipe, loops qui ne jouent que visibles.
- **Code** : `components/ProjectGallery.tsx`, `LightboxChrome.tsx`, `hooks/useLightboxSwipe.ts`, `lib/sanity/image-utils.ts`
- **Contrat** : items image|loop vidéo ; open/close/nav events analytics
- **À packager** : indépendant de Sanity (adapter image URLs)

### 3. Navigation chapitres latérale (scroll-spy)
- **Pourquoi** : pages projet longues lisibles ; signature UX desktop.
- **Pensée** : rail fixe à droite, labels au hover, section active selon ligne de focus ~42% viewport.
- **Code** : `components/ProjectChapterNav.tsx`
- **Contrat** : `chapters: { id, label }[]`
- **Idées upgrade** : gauche/droite, mobile bottom dots, progress bar

### 4. Hover preview cartes projets
- **Pourquoi** : vibe “studio reel” sans ouvrir la page.
- **Pensée** : image → MP4/Vimeo muet au hover desktop seulement.
- **Code** : `components/ProjectCard.tsx`
- **Limite** : coût réseau ; ne pas autoplay partout sur mobile

### 5. Filtres projets + deep links
- **Pourquoi** : Showreel / Pro / Perso avec URL partageable.
- **Pensée** : `?filter=` + `#projects`, scroll conservé (Lenis-aware).
- **Code** : `ProjectGrid.tsx`, `ProjectFilter.tsx`, `lib/home-navigation.ts`

---

## Tier B — Studio / contenu (valeur agence)

### 6. Layout de page CMS (blocs réordonnables)
- **Pourquoi** : le client compose la page projet sans dev.
- **Pensée** : `pageBlocks` ordonnés → rendu front ; preview wireframe Studio.
- **Code** : `sanity/components/ProjectLayoutInput.tsx`, `lib/project-layout.ts`, `ProjectPageBlocks.tsx`

### 7. Bulk upload images/vidéos
- **Pourquoi** : importer 20 assets d’un coup.
- **Code** : `sanity/components/BulkGalleryArrayInput.tsx`, `BulkVideoArrayInput.tsx`

### 8. Action Traduire (FR → EN/ES)
- **Pourquoi** : multilangue sans ressaisie manuelle.
- **Pensée** : DeepL si clé, sinon MyMemory ; garde-fous anti-traductions pourries.
- **Code** : `sanity/actions/translateDocumentAction.tsx`, `app/api/translate`, `lib/translate-core.ts`

### 9. Badges optimisation média
- **Pourquoi** : savoir si la vidéo est encore “brute Sanity” ou déjà sur R2.
- **Code** : `sanity/badges/mediaOptimizationBadge.tsx`, `lib/media-optimization.ts`

---

## Tier C — Infra média (fort argument business)

### 10. Media Pipeline (Sanity → FFmpeg → R2 → revalidate)
- **Pourquoi** : bande passante Sanity chère ; R2 egress gratuit ; qualité contrôlée.
- **Pensée** :
  1. détecter assets vidéo non optimisés
  2. transcode selon usage (showreel / player / loop / background)
  3. upload R2
  4. patch URLs Sanity
  5. revalidate site
- **Code** : `scripts/process-sanity-media.mjs`, `.github/workflows/optimize-sanity-media.yml`, `docs/automatic-media-pipeline.md`
- **Valeur vente** : très haute pour tout portfolio vidéo

### 11. Bloc multi-médias
- **Pourquoi** : un projet mélange MP4, Vimeo, Instagram, LinkedIn…
- **Code** : `components/MediaBlock.tsx`, `lib/media.ts`, `app/api/instagram-thumbnail`

---

## Tier D — Analytics kit (nouveau, dogfood)

### 12. Analytics Kit “max”
- **Pourquoi** : savoir ce que les gens regardent vraiment (vidéos, filtres, scroll, temps).
- **Pensée** : couche maison → Vercel Analytics + batch `/api/analytics` (sink futur PostHog/warehouse).
- **Code** :
  - `lib/analytics/*`
  - `components/analytics/AnalyticsProvider.tsx`
  - `app/api/analytics/route.ts`
- **Events** : session, page_view, engagement, scroll_depth, clicks, outbound, vidéo, lightbox, filtres, langue, chapitres, CTA, erreurs, return visitor
- **Opt-out** : `NEXT_PUBLIC_ANALYTICS_ENABLED=false` ou Do Not Track
- **Doc détaillée** : `docs/analytics-kit.md`

---

## Hors catalogue (utile mais pas produit)

- Grain overlay, favicon, titre d’onglet fixe
- Lenis seul
- DA cinématique / liquid-glass (skin)
- Scripts one-shot migration
- Header legacy non branché

---

## Roadmap extraction lib

Ordre recommandé :

1. **Analytics Kit** (fait, dogfood)
2. **Chapter Nav** (petit, propre)
3. **Video Player** (fort différenciant)
4. **Gallery/Lightbox**
5. **Media Pipeline** (doc + scripts npm package)
6. **CMS Layout + Bulk upload**

Structure cible plus tard :

```text
packages/
  analytics-kit/
  video-player/
  project-gallery/
  chapter-nav/
  media-pipeline/
docs/product-catalog.md  ← ce fichier
```

---

## Offre commerciale type (brouillon)

| Pack | Modules | Positionnement |
|------|---------|----------------|
| **Portfolio Motion** | Player + Gallery + Chapter Nav + Filtres | Site créatif clé en main |
| **Studio Pro** | + Layout CMS + Bulk + Translate | Client autonome |
| **Media Cloud** | + Pipeline R2 | Coûts Sanity maîtrisés |
| **Insights** | + Analytics Kit | Pilotage contenu |

---

## Règle d’or

> On développe d’abord **sur Be Graphix**.  
> Si ça marche 2 semaines en prod → on documente → on extrait.  
> Sinon on tue l’idée.
