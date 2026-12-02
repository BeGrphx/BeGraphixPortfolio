# Analytics Kit — Be Graphix

Kit de tracking first-party poussé au maximum, dogfoodé sur ce portfolio.

## Objectifs

- Combien de gens viennent
- Combien de temps ils restent (engagement réel, pas juste onglet ouvert)
- Jusqu’où ils scrollent
- Où ils cliquent
- Quelles vidéos ils regardent (et jusqu’à quel %)
- Quels filtres / langues / chapitres ils utilisent
- Rage clicks, erreurs JS, visiteurs de retour, UTM

## Architecture

```text
UI / hooks
   ↓
trackEvent()  →  Vercel Analytics (dashboard)
   ↓
queue batch   →  POST /api/analytics  (sink futur : PostHog, BigQuery…)
```

### Fichiers

| Fichier | Rôle |
|---------|------|
| `lib/analytics/track.ts` | API `trackEvent` / flush |
| `lib/analytics/ids.ts` | visitorId / sessionId anonymes |
| `lib/analytics/types.ts` | noms d’events |
| `components/analytics/AnalyticsProvider.tsx` | tracking global page |
| `app/api/analytics/route.ts` | réception batch serveur |

## Events trackés

### Session & page
- `session_start`
- `return_visitor`
- `page_view` (path, locale, referrer, UTM, title)
- `page_leave` (engaged_ms, total_ms, scroll %)
- `engagement_heartbeat` (toutes les 15 s si onglet visible)
- `visibility_hidden` / `visibility_visible`
- `scroll_depth` : 25 / 50 / 75 / 90 / 100

### Clics
- `click` (éléments interactifs + `data-track`)
- `outbound_click`
- `cta_click`
- `nav_click` (via labels)
- `rage_click` (≥3 clics/s sur la même cible)

### Produit Be Graphix
- `filter_change`
- `language_change`
- `project_card_hover` (1× / session / projet)
- `project_card_click`
- `chapter_view` / `chapter_nav_click`
- `lightbox_open` / `lightbox_nav` / `lightbox_close`
- `video_play` / `video_pause` / `video_progress` (25/50/75/100) / `video_ended` / `video_fullscreen` / `video_mute`

### Technique
- `error` (window.onerror)
- `copy` (longueur sélection)

## Identifiants

- `visitorId` : `localStorage` (`bgx_vid`) — anonyme, first-party
- `sessionId` : `sessionStorage` (`bgx_sid`)
- Pas d’email, pas de nom, pas de contenu collé

## Opt-out / debug

```env
# désactiver tout le kit
NEXT_PUBLIC_ANALYTICS_ENABLED=false

# logs serveur des batches
ANALYTICS_DEBUG=1
```

Respecte aussi `navigator.doNotTrack === "1"`.

## Où lire les données

### Dashboard maison (recommandé)
**https://www.portfolio-begraphix.com/insights**

- Protégé comme le Studio (Basic Auth : `STUDIO_ACCESS_USER` / `STUDIO_ACCESS_PASSWORD`)
- Graphiques : visiteurs, pages, referrers, pays, devices, vidéos, filtres, langues
- Stockage events : Cloudflare R2 (`analytics/events/YYYY-MM-DD/...`)

Variables R2 nécessaires **aussi sur Vercel** (pas seulement GitHub) :
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_ENDPOINT`
- `R2_BUCKET_NAME`

### Autres
1. **Vercel → Analytics → Custom Events**
2. **Speed Insights** (Web Vitals)
3. `/api/analytics` + `/api/analytics/summary`

## Marquer un élément à tracker

```tsx
<button data-track="cta:contact" onClick={...}>Contact</button>
```

## Limites actuelles

- Pas de session replay (ajouter PostHog si besoin)
- Pas de heatmaps graphiques (rage + scroll depth en attendant)
- Les custom events Vercel Hobby ont des quotas — surveiller l’usage
- `engagement_heartbeat` est volontairement dense pour dogfood ; on pourra réduire en prod client

## Roadmap produit

1. Dashboard interne simple (agrégation `/api/analytics` → KV/Postgres)
2. Connecteur PostHog optionnel
3. Funnel “home → filtre → projet → play vidéo → 50%”
4. Alertes “vidéo jamais jouée” / “lightbox jamais ouverte”
