# Skill inventory for the CHEAT CODE craft pass

All linked skills are available under `site/.agents/skills/`. Directory junctions point to the original YBS or user installation, preserving each skill's companion files and relative paths. CHEAT CODE received the Motion and UI/UX Pro Max installs described below. No application source, dependency manifest, or working tree under YBS SYSTEM was changed.

| Skill | Accessible path | Source / version evidence | Companion status | Role in this pass |
|---|---|---|---|---|
| `redesign-existing-projects` (Taste) | `site/.agents/skills/redesign-existing-projects` → YBS `.agents/skills/redesign-existing-projects` | `Leonxlnx/taste-skill` (YBS installation) | Full directory linked | Keep this an incumbent refinement; fix the phone composition without replacing the site. |
| `apple-design` | `site/.agents/skills/apple-design` → YBS `.agents/skills/apple-design` | `dickwu/apple-design-skill` | Full references/scripts linked | Touch targets, hierarchy, responsive behavior, focus and accessibility review. |
| `impeccable` | `site/.agents/skills/impeccable` → YBS `.agents/skills/impeccable` | `pbakaus/impeccable`, installed v4.3.1 | Full references/scripts linked | Context checkpoint and one final detector pass. |
| `ui-skills` | `site/.agents/skills/ui-skills` → YBS `.agents/skills/ui-skills` | `ibelick/ui-skills` | Full directory linked | Select focused interaction and accessibility guidance. |
| `better-typography`, `better-layout`, `better-colors`, `better-accessibility`, `better-interface`, `better-ui` | `site/.agents/skills/<name>` → user `.agents/skills/<name>` | `boraoztunc/skills` equivalents in the user installation | Full directories linked | Typography, responsive geometry, neutral palette, semantic controls, focus and reduced-motion checks. |
| `glass-dark-ui`, `progressive-blur`, `visual-style-presets` | `site/.agents/skills/<name>` → user `.agents/skills/<name>` | User installation associated with `boraoztunc/skills` | Full directories linked | Preserve the incumbent glass treatment and soften media edges without importing another visual preset. |
| `design-dna` | `site/.agents/skills/design-dna` → user `.agents/skills/design-dna` | `zanwei/design-dna` | Full references/scripts linked; deterministic screenshot measurement is recorded locally | Record measurable portal tokens and distinguish video colors from UI colors. |
| `frontend-design` | `site/.agents/skills/frontend-design` → user `.agents/skills/frontend-design` | `anthropics/skills` fallback | Full directory linked | Distinctive, contextual composition with existing assets and typography. |
| `animate`, `animation-vocabulary`, `find-animation-opportunities`, `improve-animations`, `review-animations`, `emil-design-eng` | `site/.agents/skills/<name>` → YBS `.agents/skills/<name>` | `emilkowalski/skills` entries in `YBS SYSTEM/skills-lock.json` | Full directories linked, including recipe/reference files | Reject unnecessary motion, set timing/easing, and critique the final motion. |
| `motion-design` | `site/.agents/skills/motion-design` → user `.agents/skills/motion-design` | `lottiefiles/motion-design-skill` | Full directory linked | Choreograph the page sequence and maintain a clear hierarchy. |
| `css-animation` | `site/.agents/skills/css-animation` → user `.agents/skills/css-animation` | `neonwatty/css-animation-skill` | Full directory linked | Use CSS for bounded hover/press/focus feedback only. |
| `genjutsu` | `site/.agents/skills/genjutsu` → user `.agents/skills/genjutsu` | `AThevon/genjutsu` | Full bundle linked (`cast`, `_jutsu`, and reference folders) | Existing-site craft and motion guidance; no new visual effects were introduced. |
| `ui-ux-pro-max` | `site/.agents/skills/ui-ux-pro-max` | `nextlevelbuilder/ui-ux-pro-max-skill`, installed with its Universal CLI | `SKILL.md`, `scripts/`, and `data/` retained | Audit hierarchy, mobile patterns, density and conversion. Its generated palette/font preset was rejected because it conflicts with the portal identity. |
| `motion` | `site/.agents/skills/motion` | `motiondivision/ai-kit`, official Motion skills folder copied from the local checkout | Full `best-practices/`, `codex/`, and related companion folders retained | Motion for React implementation reference. The hosted-MCP installer was not run. |

## Duplicate and source decisions

- YBS has `.agents/skills` and alternate agent directories. The project `.agents/skills` copy was selected as the canonical reference because `YBS SYSTEM/skills-lock.json` records its upstream versions. User-level specialized skills were linked only when no YBS-specific copy was the source of truth.
- `Awesome Design` could not be identified in the YBS lockfile, `.agents/skills`, `.claude/skills`, or the relevant user skill directories. Its identity remains unresolved; no similarly named repository was substituted.
- The official Motion AI Kit install command configures hosted services as well as local skills. Only its local full Motion skill folder was copied; no MCP server or paid service was configured.
- The UI/UX Pro Max CLI added `banner-design`, `brand`, `design`, `design-system`, `slides`, and `ui-styling` alongside the requested `ui-ux-pro-max` folder. The recursive removal was rejected by the workspace safety review. These folders remain untouched and are not used by this pass.
- The existing CHEAT CODE project had no installed skill folder before this pass. Its selected complete skill directories are now reachable through `site/.agents/skills`.

## Applied guidance

- UI/UX Pro Max and Taste informed hierarchy, mobile composition, density and active-route visibility.
- Design DNA and the approved local screenshots informed the CSS tokens; the output palette was not allowed to overwrite the existing silver/black theme.
- Apple Design, UI Skills and the focused `better-*` guides informed direct mobile navigation, 44px controls, stable focus, keyboard operation, semantic expanded states and reduced motion.
- Emil's animation guidance and the Motion skill informed single ownership, transform/opacity route changes, question lockout and short disclosure transitions. CSS remains for fast color and press feedback.
- The existing About scrub was inspected and preserved as the sole owner of its scroll narrative. No GSAP, Three.js, Remotion, Motion+, or second animation runtime was added.
