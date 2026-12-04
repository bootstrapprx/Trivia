# UI Registry — Trivia Concursos (`trivia.kodoo.online`)

## Baseline — Established 2026-11-29

*This baseline captures the Trivia editorial design system across the Landing Page and Study Station.*

| Property | Pattern / Token |
| ---------------- | ------------- |
| Page background (Light / Dark) | `#f2f0ea` (`--background`) / `#101d1b` (`html.dark-mode`, `.new-shell.dark-mode`) |
| Sidebar / Hero surface | `#183432` (Deep Forest) with `#214844` elevated dark cards |
| Card surface (Light / Dark) | `#f9f8f4` (`paper-section`) / `#162724` (`.dark-mode`) |
| Card border | `border: 1px solid #d7d8d0` + `border-top: 3px solid #244c45` (dark: `#2a423d`) |
| Card radius | `6px` (`rounded-md` / `--radius: .55rem`) |
| Primary CTA button | `.new-primary` / `.landing-btn-primary` (`bg-[#e76f51]` hover `#cd5d46`, white bold text, crisp offset shadow) |
| Secondary / Outline button | `.paper-button` (`bg-[#e9b673] text-[#214844]`) or `.new-outline` (`border-[#cfd4cc]`) |
| Typography — Display | `'DM Serif Display', serif` (`font-weight: 400`, tight tracking `-0.04em`) |
| Typography — UI & Body | `'DM Sans', sans-serif` (`12px–15px`, kickers `9px–10px` uppercase `letter-spacing: 0.14em–0.16em`) |
| Accent palette | Terracotta `#e76f51` (Base / CTAs), Warm Gold `#e9b673` (180 / Highlights), Jade `#438d79` (360 / Success) |

---

### LandingPage

File: `web/client/src/components/LandingPage.tsx`
Last updated: 2026-11-29

| Property | Class / Value |
| ---------------- | --------------- |
| Background | `.landing-root` (`#f2f0ea` light / `#101d1b` dark) + `.landing-hero` (`#183432`) |
| Border | `border: 1px solid #d7d9d0`, `border-top: 4px solid` (`#e76f51` / `#dfaa5b` / `#214844`) |
| Border radius | `6px`–`8px` |
| Text — primary | `#202827` (light), `#fff` on hero, `#e9eee8` (dark) |
| Text — secondary | `#64746c` (light), `#bdd0c7` on hero, `#9bb1a6` (dark) |
| Spacing | Container `max-width: 1180px; padding: 0 32px`, sections `padding: 76px 0`, cards `25px–28px` |
| Hover state | `transform: translateY(-1px)` + `#cf5c40` on primary CTAs |
| Shadow | `0 26px 60px rgba(8, 22, 20, 0.36)` on hero interactive stage card |
| Accent usage | `#e76f51` primary CTA & hero bottom rule, `#f2bd80` italic serif emphasis |

**Pattern notes:**
Shown at `/` for unauthenticated visitors and `/apresentacao` for authenticated users. Includes interactive 3-layer stage preview, live AppImage download probe (`/api/downloads/desktop-info`), and educator bridge to `kodoo.online`.

---

### Shell & Navigation Rail

File: `web/client/src/pages/Home.tsx`
Last updated: 2026-11-29

| Property | Class / Value |
| ---------------- | --------------- |
| Background | `.new-rail` (`#183432`), `.new-header` (`rgba(242,240,234,.88)` light / `#101d1b` dark) |
| Border | `border-right: 1px solid rgba(255,255,255,0.08)`, header `border-bottom: 1px solid #deded6` (`#253b37` dark) |
| Border radius | `6px` on nav buttons, `8px` on `.quick-search-modal` |
| Text — primary | `#fff` in rail, `#263735` in main (`#e9eee8` dark) |
| Text — secondary | `#b4c7c0` inactive rail items, `#84a198` section kickers |
| Spacing | Rail `width: 254px; padding: 18px 14px 14px`, `.rail-nav-scroll` internally scrollable (`flex: 1; min-height: 0; overflow-y: auto`) |
| Hover state | `rgba(255,255,255,0.07)` on rail buttons, `#d9674f` active state |
| Shadow | `0 6px 16px rgba(0,0,0,0.18)` on active nav item |
| Accent usage | `#e76f51` active item & search modal top rule, `#e9b673` active layer badge |

**Pattern notes:**
`.new-rail` must always remain bounded to `height: 100vh; max-height: 100vh; overflow: hidden` with `.rail-nav-scroll` handling vertical overflow so items never spill below the fold. `html.dark-mode` and `body.dark-mode` stay synchronized with `.new-shell.dark-mode`.

### Catálogo de cursos

O card de tema usa `QuickLiquidSurface` e os tokens `--portal-*`. O seletor nativo de profundidade aparece quando há mais de uma versão. A ação de abertura usa o botão de contorno com o link da versão selecionada.
