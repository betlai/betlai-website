# BETLAI — corporate website

Website for BETLAI PRIVATE LIMITED. Content, palette, logo, icons and photography come from the
*BETLAI 2027 Storybook Pitch Deck* plus the pack shots, farm photographs and leaf cut-outs supplied later.

**Five chapters, in order:** Home · Our Story · About Us · Products · Our Vision. **Contact Us** is a page, not a chapter: it is not numbered and shows no "Chapter" label.
*Our Vision* (where BETLAI aims to go, including its purpose, long-term direction and future outlook); there is no separate Our Purpose chapter and no Process chapter, and Home carries no purpose, direction or outlook section. Our Vision is chapter 5. The Contact Us page (details, social links and the enquiry form) is reached from the header's "Contact us" pill, the mobile menu and the footer's "Send an enquiry" button; its route has `numbered: false` in `src/routes.ts`. The "/ 05" total in the page headers counts only the numbered routes.
(`/approach`, `/process` and `/purpose` still resolve, to Home, so old links keep working.)

The ® mark (`RegMark` in `src/components/ui.tsx`) is shown only beside the logo in the Home hero. The header, the footer and the Vision page's "A shared future" orbit show the logo without it.

## Run it

```bash
npm install          # react, react-dom, esbuild, typescript (+ @types/react for type-checking)
npm run build        # writes dist/ (deployable site) and preview/ (portable copy)
npm start            # serves dist/ on http://localhost:4173
npm run preview      # serves preview/ (hash routing, works from any folder or sub-path)
```

`dist/` is plain static files: one pre-rendered HTML file per route (`/`, `/story/`, `/about/`,
`/products/`, `/vision/`, `/contact/`), `404.html`, `sitemap.xml`, `robots.txt`.
Upload it to any static host. Set `SITE_URL=https://your-domain npm run build` so canonical URLs and the
sitemap use your real domain (default: `https://www.betlaigroup.com`).

`preview/` uses `#/route` URLs and relative paths, so it opens from any folder or sub-path.

## Where things live

| What | Where |
| --- | --- |
| All copy (hero, story, flavours, values, vision) | `src/content.ts` |
| Company details: address, phone, email, GSTIN, CIN, social links, founder name/title | `src/config.ts` |
| Chapter list, titles, descriptions, URL aliases | `src/routes.ts` |
| Pages | `src/pages/` (`Home`, `Story`, `About`, `Products`, `Vision`, `Contact`); copy for the Vision page is in `src/content.ts` (`VISION_PAGE`; `PURPOSE` holds the supplied purpose wording, currently not shown) and its styles in `src/styles/vision.css` |
| Header, footer, chapter navigation | `src/components/Layout.tsx` |
| Enquiry form (Contact chapter) and the pop-up enquiry dialog (About, Products) | `src/components/Contact.tsx` + `ContactForm.tsx` |
| Scroll-controlled storyboard film (Home) | `src/components/StoryScene.tsx` (section, scroll → progress, still picture when there is no WebGL2), `src/scene3d/storyFilm.ts` (the ten-stage timeline, leaves, camera), `src/scene3d/engine.ts` (WebGL2 renderer: backdrop, matte pouch, candy, leaves, bloom), `src/scene3d/math.ts` (helpers) |
| Home hero: the original first design (dark blurred leaf photo, the big floating leaf and its four companions, `LeafCluster`) | `LeafCluster` in `src/components/ui.tsx` (`LEAVES` = position, size, depth and blur of each leaf); background `hero-leaves` with `.hero__veil` in `src/styles/layout.css` |
| Products page: each product on the first design's 3D stage (sand disc, slow dashed ring, packs floating forward, tilting with the pointer) | `PackStage` in `src/pages/Products.tsx`, `BrewStage` in `src/components/Flavours.tsx`; styles `.stage3d*` in `src/styles/components.css` |
| About hero: the original leaf photograph (`bg-leaf-a`) as background and the original rounded picture card (the hands-holding-a-betel-leaf photo, `hands-leaf`). On load one droplet falls onto the card's centre, ring waves spread over the background photograph and the drop of water that grows out of the impact squares off into the card and resolves, centre first, into the picture, which then floats gently. Card shadow fixed at 20 % | `WaterReveal` in `src/components/WaterReveal.tsx` (timings `T0`, `FORM`, `LAND`), the two small WebGL2 layers (rings over the background, growing drop around the card) in `src/components/water.ts`, styles `.hero-card` / `.card-*` / `.orb-*` / `.hero__water` in `src/styles/vision.css`. Both canvases are removed when finished. Without WebGL2 a CSS version runs; with reduced motion the card is shown at once |
| Betel Brew flavour stage + flavour dialog | `src/components/Flavours.tsx` |
| Betel-leaf cursor (fine pointers only) | `src/components/LeafCursor.tsx`, `public/assets/img/cursor-leaf.png` |
| Styles | `src/styles/` (`tokens`, `base`, `layout`, `components`, `pages`, `scenes`, `story`, `vision`, `transitions`) |

## Responsive scale

Checked on phones (320–430 px), tablets (768/820/1024), laptops (1280/1366/1440/1536), desktops (1920) and wide screens (2560, 3440), portrait and landscape.

* **Everything is in `rem`** (type, spacing, cards, images, hero heights). Only hairlines (1–3 px borders) are in px. The root size is the normal 16 px up to 1440 px wide
  and then grows smoothly (`tokens.css`: ≈ 18 px at 1920, 20.7 px at 2560, 24 px from 3360), so on a big screen the whole page scales together instead of
  sitting small in the middle.
* **One centred container** (`.container` in `base.css`): `width: 100%; max-width: calc(var(--container) + 2 * var(--gutter)); margin-inline: auto; padding-inline: var(--gutter)`.
  The header bar uses the same rule, so the logo and the content share one left edge. `--container` is a ceiling (112 rem); below it the content fills the screen minus the gutters.
* **Breakpoints 768 / 1024 / 1440** (`tokens.css`) set the page margin (`--gutter`) and the space between sections (`--space-section`):
  | width | gutter | content width | section spacing |
  |---|---|---|---|
  | < 768 (phone) | 20–30 px | ≈ 89 % | 4.5 rem |
  | ≥ 768 (tablet) | 4 vw, 30–44 px | ≈ 92 % | 4.5–6.5 rem |
  | ≥ 1024 (laptop) | 4.5 vw, 44–64 px | ≈ 91 % | 6–9 rem |
  | ≥ 1440 (desktop) | 5 vw | 90 % at every width | 7 vw, 7–10 rem |

  The side gaps therefore stay at about 5 % of the screen on wide monitors (they used to grow to 15 % at 2560). Text sizes are fluid (`clamp()` + the root size above).
  The header height has its own steps at 1920 / 2560 / 3200.
* **Smaller screens** keep their own queries in each style sheet (burger menu below 1040 px, one-column layouts below 900/860 px, tighter spacing below 640/520 px).
* Layouts use `grid`/`flex` with `minmax(0, 1fr)`, `clamp()` and percentages; images are `max-width: 100%` with `height: auto` or a fixed `aspect-ratio`, so they scale with their box.
* The WebGL water on the About hero reads the root size (`geo.u` in `WaterReveal.tsx`, `uU` in `water.ts`) so its ripples, shadow and corner radius scale like the CSS.

## Things to fill in

| What | Where | Note |
| --- | --- | --- |
| Enquiry form backend | `FORM_ENDPOINT` in `src/config.ts` | Empty = no backend. The form validates, then tells the visitor plainly that nothing was sent and offers a pre-filled email instead. Point it at any service that accepts a JSON `POST` (Formspree, Getform, your own API). |
| Social links | `SOCIAL_LINKS` in `src/config.ts` | Instagram, Facebook, X, YouTube and Threads are shown in the footer and on the Contact chapter. Another network needs an entry here and a glyph in `src/components/Contact.tsx`. |
| Founder narrative and flavour copy | `STORY`, `FLAVOURS` in `src/content.ts` | One place each, so exact wording can be swapped in without touching layout. |

## How the motion works

* **3D page transitions** — `src/router.tsx` keeps the leaving chapter mounted while the next enters; both
  become viewport-sized layers, the old one recedes in depth while the new one swings in (reversed for Back).
  `TRANSITION_MS` is 1.1 s.
* **Storyboard film (Home)** — a sticky section with one `<canvas>`; the scroll bar plays a real-time WebGL2 scene
  (no 3D library). `engine.ts → draw(p, idle)` is a pure function of scroll progress `p`, so scrolling back plays the
  film backwards. The ten stages sit at the storyboard's scroll percentages: 0–5 % opening picture with a dozen leaves already floating on the glow · 5–20 % more single leaves float in
  from every side and all swirl round the centre · 20–35 % zoom and swirl · 35–50 % converge into one ball of leaves · 50–60 % the ball becomes the
  candy · 60–70 % pouch rises under the candy · 70–80 % pouch opens · 80–90 % candy falls in · 90–95 % pouch closes and
  seals · 95–100 % final reveal on stone. `idle` is a free-running clock: it adds a gentle drift and keeps the
  leaves circling the centre even when the scroll stands still (`idleSpin` in `storyFilm.ts`).
  The timeline is `storyFrame(p)` in `src/scene3d/storyFilm.ts` (stage boundaries are the numbers in `poseVortex`,
  `candyState`, `pouchState`, `camera`). From stage 06 to 09 the camera stands back far enough to show the whole pouch
  while the candy drops in (`Z`, `ty`, `el` in `camera`; `HOVER_Y` is the candy's height above the mouth).
  * **Leaves**: 34 leaves, all of them the perfectly shaped, symmetric heart-shaped cut-outs (`PERFECT` in `storyFilm.ts` lists them; no stems, shoots or sprigs). `buildStoryLeaves`: the quota list `plan` says how many go where.
    Sizes come from the lists `SZ_WIDE`, `SZ_SINK`, `SZ_BALL`, and `view()` gives every leaf its own angle to the
    camera (face-on, three-quarter or steep). More or fewer leaves: change the numbers in `plan`.
  * **Opening picture (stage 01)**: every third leaf (and the first two edge leaves) is given a start moment before the
    film begins (`L.s < 0` in `buildStoryLeaves`), so it is already on its orbit and drifting at the first frame.
  * **Leaves floating in (stages 02–03)**: each other leaf starts outside the picture at its own angle (`rimOf`) and glides
    in to its orbit on a curve (`enterOf`, `ENTER` = how much scroll the glide takes; the leaf's own start moment is
    `s`). On its orbit it keeps turning with the scroll and with the clock (`idleSpin`), and swings a little nearer
    to the camera and away again (`zo` in `poseVortex`). The edge leaves (`poseAmb`) arrive the same way.
    On a landscape screen a leaf points along the radius of the swirl; on a portrait screen (phones) `leafAngle` stands the leaves upright
    (tip up or down, with a lean and a sway) so they do not lie on their side at the edges (`portraitOf` blends the two by screen shape).
  * **Leaves → ball → candy (stages 04–05)**: the leaves gather into a ball, each starting at its own moment (`g` in `poseVortex`).
    Solid leaves are drawn with depth testing (`renderLeaves` pass 0 in `engine.ts`: they write depth, edges are smoothed by
    alpha-to-coverage), so a leaf is hidden exactly where another leaf is in front of it and nothing pops when two leaves change
    order. Then the ball settles onto the candy: it is pressed flat along the viewing direction (`k`) while the leaves turn to
    face the camera, and one ripening wave (`form`, spreading from the middle outwards) runs through the leaves *and* through the
    candy photograph under them. Where the wave has passed, a leaf shows the candy's own picture at that spot of the screen
    (`candyLook` in `LEAF_FS` / `CANDY_FS` is shared), and the part of the leaf outside the candy's outline is worn away by a
    faster wave (`ero`). So the leaves turn into the candy: there is no opacity cross-fade and no growing plane. The leaves let go
    only after the picture has formed (`alpha` in `poseVortex`), when they already look exactly like the candy.
  * **Candy into the pouch (stages 06–09)**: the candy rises well clear of the pouch (`HOVER_Y`), the pouch rises
    without overshoot, and the candy drops straight into the mouth. It darkens gradually below the lip (`uLip` in
    `CANDY_FS`) and then goes behind the front panel, so it is never cut off or drawn across the pouch. The glows are
    drawn behind the candy and the pouch (see `drawStory`), so they can never wash the candy out. The ambient leaves keep
    to the outer part of the picture from stage 06 to 09 (`clear` in `poseAmb`).
  * **Colours** are sampled from the storyboard: the backdrop is `ramp()` in `SBG_FS` (cream centre → sage → forest
    green; `glow` and `dark` in `storyFrame` widen or narrow it per stage), the stone is in the same shader, and
    `COMP_FS` is a soft filmic tone map (no hue shifts).
  * **The pouch is matte** (`PACK_FS`): diffuse light only, no reflections and no highlights; the sheen that was baked
    into the artwork is toned down.
  * **No motion blur**: every picture is one crisp frame (`draw()` in `engine.ts`). The flash as the ball becomes the candy, the
    starburst rays behind the candy, the golden burst at the mouth, the short spark strokes beside the pouch and the fine
    grain are all part of the film. The film starts only after every leaf cut-out is on the GPU (up to 4 s, then it starts
    anyway), so a leaf never swaps its picture or fades in mid-film. The scroll progress is smoothed with a 0.15 s time
    constant (`ps` in `StoryScene.tsx`) so uneven wheel steps do not show.
  The golden glow and the short strokes beside the pouch are from the storyboard; there are no star or sparkle shapes.
  Resolution follows the device (capped at 1.5× pixel ratio) and drops by itself on a slow machine. On phones the
  camera stands back so the pouch fits across the width. Under reduced motion it shows the finished frame. Without
  WebGL2 (or if the GPU context is lost) the section shows a still picture of the pouch with the caption.
  The scroll length is `.ls { height }` in `scenes.css` (450vh = about 3.5 screens of travel, roughly 4 seconds at a relaxed scroll pace). The GL scene exists only while its section is within about one
  and a half screens of the viewport. Assets are built by `scripts/prepare-scene3d-assets.py` into
  `public/assets/scene3d/` (leaves turned mid-rib vertical, the candy photo cropped, the pouch art).
* **Cursor** — only on devices with a fine, hovering pointer. Pivots on the leaf tip so the tip is the click
  point, tilts with movement, grows over links and buttons, and gives the native cursor back over text fields
  and inside dialogs.
* **Reduced motion** is honoured automatically (`prefers-reduced-motion`) and through the footer "Motion"
  toggle (stored in `localStorage` as `betlai-motion`).

## Assets

`scripts/prepare-assets.py <folder>` rebuilds deck images and icons into `public/assets/img`
(WebP at several widths, plus `src/image-manifest.json`). `scripts/prepare-supplied-assets.py` does the same for
the supplied pack shots, farm photos and leaf set (`public/assets/leaves`, `src/leaf-set.json`).
`scripts/prepare-scene-assets.py --sheet <leaf-types.png> --pouch <pack.png> --leaf <leaf.png>` adds the extra leaf types (shoots, stemmed,
curled, young leaves; `leaf-27…48`) (`leaf-set.json` and the leaf images).
`scripts/prepare-scene3d-assets.py` then prepares the 3D scene's assets (see above).

Fonts: **Caladea** (headings) and **Carlito** (body), open-licence metric-compatible equivalents of the deck's
Cambria and Calibri, shipped as WOFF in `public/assets/fonts`.

## Content notes

- Site copy states only what the deck and supplied material support: no certifications, capacity, revenue,
  market-share or award claims.
- Pack artwork carries on-pack wording of its own; any wellness wording on packs needs FSSAI-compliant
  substantiation. The site copy makes no health claims.
- The registered address is shown exactly as registered (including "Thiruppuvanam Taluk"); elsewhere the
  business is located in Sivagangai.

## Home: hero + scroll film = one canvas, header logo

* **The hero and the scroll film are one continuous canvas.** `StoryScene.tsx` receives the hero (`lead`: copy, floating leaves, scroll cue) and its photo + veil (`heroBg`) and renders them together in `.home-flow`.
  The film's pinned stage (`.ls__sticky`) sits inside `.home-stage`, an absolutely positioned track exactly as tall as the whole flow, so it is on screen from the very top of the page; the hero's photo sits on it as `.home-hero-bg`, and the hero's copy and leaves scroll in normal flow above it.
  As you scroll through the hero, `--hs` (0 → 1, set by `StoryScene`) moves a soft mask up `.home-hero-bg` (`--band`, 62svh), so the hero photo dissolves into the film's own backdrop. The alpha ramp is a smootherstep in nine stops (`--m0…--m7`), not a straight line, so the edge has no visible crease.
* **Normal scroll after the film.** The stage's track ends where the flow ends, so the stage lets go exactly when the film reaches `p = 1` and scrolls away with the page; the next section follows it edge to edge and never slides over it.
  (Do not give the stage a negative margin to pull it up: sticky then pins a whole screen too long and the next section covers it.)
* **Nothing is clipped at the boundary.** No ancestor of the hero's leaves clips vertically (`.hero--home` and `.hero--home .leaves` are `overflow: visible`), so the leaves cross from the hero into the film whole.
  Only horizontal overflow is clipped, once, on `.home-flow` with `overflow-x: clip` (at the page edge, the same line as the viewport; `clip` makes no scroll container, so the stage still sticks).
  The film's WebGL leaves are on the same pinned stage, so the ambient leaves are already there behind the hero as it dissolves.
* **The film itself is unchanged.** `.ls` is only the 450vh scroll track; the film's progress `p` is still measured on it, and all the film's effects are as before. `--p` is set on `.home-flow`.
* **No WebGL:** `.home-flow--still` keeps the hero on its own backdrop and melts it into the still pouch picture with two matching gradients (`.home-hero-bg::after`, `.ls--still::before`).
* **The header logo has one size.** `.brandmark` (`layout.css`) takes a single `--logo-w` (8.5rem on mobile, 9.5rem from 768px, 10rem from 1024px; every size scales with the root size on large screens). The lime-pill logo and the plain wordmark share one centre and are scaled so the wordmark is
  the same width in both (73.87 % of the pill image). Scrolling only fades the pill in or out.
