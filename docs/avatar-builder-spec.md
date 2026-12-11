# Avatar builder: feature specification (v2)

**Status:** DRAFT for product, design and community review. Not yet built.
**Owner:** product/design. **Clinical and content authority:** Pamela, for anything that touches health content or her audience's trust.
**Related:** the gamification system (`docs/` and `src/lib/gamification.ts`), which supplies the avatar's levels, sparkle and stars.

---

## 1. Purpose and principles

Aunty Mel's audience is women in perimenopause, menopause and after, across many countries and backgrounds. The avatar is how a woman sees her own progress, so **she must be able to see herself in it**.

1. **Parametric, not preset-driven.** Real bodies and faces vary continuously. Wherever a feature varies continuously, use a slider. Use selections only for genuinely discrete things (a hairstyle, a garment).
2. **No race or ethnicity picker.** Features are independent controls (section 4). A woman builds her own face; she is never asked to choose a racial category, and the system never infers one. See the privacy note below.
3. **She is never nudged to change herself.** No "recommended" body, skin or age. Defaults sit at the middle of each range, not at a norm.
4. **The avatar is private.** It is shown to her only. It is never part of the leaderboard unless a later, separate opt-in is designed and reviewed.
5. **Growth is earned, not chosen.** Shimmer, sparkle and the stars on her accessory come from her level and badges, and apply to every avatar, including an uploaded photo (section 9).
6. **Respect over completeness.** A culturally specific item ships only after review by people from that culture (section 11). If it cannot be done well yet, it waits.

> **Privacy note.** Under UK GDPR, data revealing racial or ethnic origin, and health data, are special-category data. A free, un-labelled slider is *not* a declaration of ethnicity, but a list of racial presets or a "heritage" shortcut would be. Do not link avatar choices to the `heritage`/`country` onboarding answers, and do not use the avatar to personalise content. A photo of a face is personal data too (section 9).

## 2. How the current build compares (v1, already shipped in this branch)

v1 is a small, closed set: 8 skin tones, 6 hairstyles, 7 hair colours, 6 outfit colours, tiara or belt. It exists to carry the shimmer, sparkle and star mechanics. **It does not meet this spec** and should be treated as a placeholder:

| v1 | Gap against this spec |
|---|---|
| 8 discrete skin tones | Needs a continuous scale with undertone (4.1) |
| One body shape | Needs body builds and sliders (3) |
| Fixed face | Needs eye, ear, nose controls (4) |
| 6 hair styles, no texture model | Needs texture, curl, density, streaks (5) |
| One headwrap | Needs a reviewed head-covering library (7) |
| Tiara or belt only | Needs a neutral star-holder for every look (8) |
| No photo option | Section 9 |

### Brand fit

The avatar's palette is taken from the logo (`public/logo.png`): the hot-pink-to-peach-to-sunshine gradient of "aunty" and the orchid of "Mel". v1 uses it for the outfit colours (pink, coral, peach, sunshine, orchid, deep plum), the cream-to-pink backdrop, the gradient ring, and the gold stars and glints. The logo's **dry-brush texture** (visible in "Mel") is **not yet used**: v1 is flat vector art. A subtle brush-stroke texture on the ring and garments is the recommended next step, to be designed with whoever owns the brand. Skin and hair colours are deliberately **not** brand colours; they follow the real range in section 4.1 and 5.3.

Keep v1's **storage rule**: only a closed set or a bounded number is ever stored, and the server validates every field (`src/lib/avatar.ts`). Free text and arbitrary colour strings are never accepted.

## 3. Body

| Control | Type | Range / options | Default |
|---|---|---|---|
| **Build** | Selection, then fine-tune with sliders | Petite · Slim · Athletic · Average · Curvy · Full-figured · Plus-size · Tall · Broad-shouldered · Short-waisted · Long-waisted · Soft midsection (see note) | Average |
| Height | Slider | 0–100 (relative, no cm or inches shown) | 50 |
| Shoulder width | Slider | 0–100 | 50 |
| Bust | Slider | 0–100 | 50 |
| Waist | Slider | 0–100 | 50 |
| Hips | Slider | 0–100 | 50 |
| Upper arm, thigh | Slider | 0–100 | 50 |
| Posture | Selection | Neutral · Softly rounded · Upright | Neutral |
| Age appearance | Slider | 0–100 (young adult to elder; **no labels or numbers**) | 55 |
| Skin details | Multi-select toggles, each with an intensity slider | Freckles · Moles · Birthmark · Vitiligo · Stretch marks · Scars · Rosacea/redness · Age spots · Fine lines | None |
| **Mobility and support** | Multi-select | Wheelchair · Walking stick · Rollator · Crutches · Prosthetic arm/leg · Hearing aid(s) · Cochlear implant · Glasses (see section 8) | None |

Notes:
- "Soft midsection" and menopause-related changes (thinning hair, softer body, age spots) are offered as neutral options, never as "problems to fix". Use plain descriptive names.
- Mobility aids and support devices are **first-class options**, drawn with the same quality as clothing, and placed in the same menu, not hidden under "accessibility".
- Garments are **fitted to the body parametrically** (each garment has the same sliders). A garment is never a flat picture stretched over a body.
- Chest and surgical-history options (for example after mastectomy) are real needs for this audience but are highly sensitive. **Flag for review** (section 11); do not ship without it.

## 4. Face

### 4.1 Complexion

| Control | Type | Range | Default |
|---|---|---|---|
| **Skin tone** | Continuous slider, 0–1000 internal steps, shown as a smooth gradient bar | Lightest to deepest natural skin tone, perceptually even (spaced in CIELAB lightness, not RGB) | Middle of the range |
| **Undertone** | Continuous slider | Cool (pink/blue) to Neutral to Warm (golden/olive) | Neutral |
| Surface | Selection | Matte · Natural · Dewy | Natural |
| Blush and flush | Slider | 0–100 | 20 |

- The bar has **numbered ticks**, never names like "fair", "tan" or "ethnic".
- Anchor the scale against a documented reference (for example the Monk Skin Tone Scale, which has a permissive licence; verify the licence and attribution requirements before use) and test that the full range is distinguishable on a phone in sunlight.
- Colours are computed from the two numbers and stored as two numbers, not as a hex string.

### 4.2 Eyes

| Control | Type | Range / options | Default |
|---|---|---|---|
| Shape | Selection with a preview, 10 or more | Almond · Round · Hooded · Monolid · Upturned · Downturned · Deep-set · Wide-set · Close-set · Protruding | Almond |
| Size | Slider | 0–100 | 50 |
| Spacing | Slider | 0–100 | 50 |
| Angle (tilt) | Slider | −20° to +20° | 0° |
| Lid fold | Slider | 0–100 | 50 |
| Lashes | Slider | 0–100 | 40 |
| **Colour** | Colour wheel plus swatches | Full natural range (brown, hazel, green, grey, blue, amber, near-black), plus a "fun colours" option. Optional **heterochromia** toggle with a second colour | Brown |
| Brows | Shape selection plus thickness and tilt sliders | | Natural |

### 4.3 Ears

| Control | Type | Range / options | Default |
|---|---|---|---|
| Size | Slider | 0–100 | 50 |
| Shape | Selection | Rounded · Pointed top · Folded · Flat · Cup | Rounded |
| Lobe | Selection | Attached · Free · Elongated (including stretched piercings) | Free |
| Set (how far from the head) | Slider | 0–100 | 40 |
| Piercings | Multi-select by position | Lobe (1–3) · Helix · Tragus · Conch | None |

Ears are often hidden by hair or a head covering. **Show an "ears hidden by your hair/covering" note** rather than silently ignoring the controls.

### 4.4 Nose

| Control | Type | Range | Default |
|---|---|---|---|
| Bridge height | Slider | 0–100 (flat to high) | 50 |
| Bridge profile | Selection | Straight · Concave · Convex (aquiline) · Wavy | Straight |
| Width (bridge) | Slider | 0–100 | 50 |
| Width (nostrils / alar) | Slider | 0–100 | 50 |
| Length | Slider | 0–100 | 50 |
| Tip | Selection with slider for projection | Rounded · Pointed · Upturned · Downturned · Bulbous | Rounded |
| Piercing | Selection | None · Stud · Hoop · Septum | None |

### 4.5 Rest of the face

Face shape (slider between narrow/long and wide/round, plus jaw and cheekbone sliders), lips (fullness and width sliders, shape selection), chin, forehead height. Same pattern: slider for anything continuous.

### 4.6 Representing many backgrounds

Do not build "ethnic presets". Instead:

- **Feature libraries.** Each of eyes, nose, lips, brows and face shape has a rich set of base shapes, and the sliders move continuously between and beyond them. This is what lets one system cover very different faces without categorising people.
- **Authors and reviewers.** The shapes are drawn or reviewed by artists and sensitivity readers from a range of communities (section 11). Avoid the common failure of one "default" face with other faces made by changing colour or a few features.
- **Optional "starting looks".** A short gallery of 12 or more starting faces for people who do not want to start from a blank face. Each is labelled by a **description of the look, never an ethnicity** ("Round face, deep-set eyes"). Women of the relevant communities review them. Skippable.
- **Test with real people**, specifically asking "does this let you make someone who looks like you or your mother?" across at least the main regions our users come from.

## 5. Hair

### 5.1 Texture and structure

| Control | Type | Range / options | Default |
|---|---|---|---|
| **Texture** | Selection with pictures, plus a slider for the in-betweens | Straight · Wavy · Curly · Coily · Afro-textured · Kinky | Wavy |
| Curl pattern (tightness) | Slider | 0–100, from loose waves to tight coils | Set by texture, then adjustable |
| Curl definition | Slider | 0–100 (frizzy to defined) | 50 |
| Density (thickness of the head of hair) | Slider | 0–100 (fine/thin to very full) | 50 |
| Strand thickness | Slider | 0–100 | 50 |
| Length | Slider | 0–100, plus a "stretched vs shrunk" toggle for tight curls so shrinkage is shown accurately | 40 |
| Hairline | Selection | Natural · Receding · High forehead · Widow's peak · Thinning at the temples | Natural |
| Parting | Selection | Centre · Side · Zig-zag · None | Side |
| **Thinning** | Slider | 0–100 (common in menopause; neutral wording) | 0 |

Pictures for texture must be **photographically accurate and reviewed** (section 11). Do not rely on a single typing system as the only label; some widely used hair-type charts are criticised for ranking some textures as "better" than others. Use descriptive names and pictures.

### 5.2 Styles

A library per texture, rather than one shared list: loose, ponytail, bun and top-knot, braids (box, cornrows, French, fishtail), twists, locs (several widths), Bantu knots, afro, silk press, pixie, bob, shaved sides, bald and "going natural". **Flag the whole list for review** (section 11).

### 5.3 Colour

| Control | Type | Range / options | Default |
|---|---|---|---|
| Base colour | Colour wheel plus natural swatches | Black through every natural brown, red, blond, white, plus grey and fun colours | Brown |
| Grey | Slider | 0–100% | 0% |
| Grey pattern | Selection | Even · Temples · Streak at front · Salt-and-pepper | Even |
| Ombre / highlights | Slider for amount, colour pickers | | None |

### 5.4 Streaks

| Control | Type | Range / options | Default |
|---|---|---|---|
| Add a streak (up to 4) | Button | | None |
| Placement | Selection | Front · Face-framing · Underlayer · Tips/ends · Root · Crown · Side | Front |
| Width | Slider | 0–100 | 20 |
| Colour | Colour wheel plus swatches | | Gold |
| Remove | Button per streak | | |

### 5.5 Hair clips and accessories

Selection, multiple allowed, each with a colour control and a placement slider: clips, claw clip, headband, scrunchie, hair pins, hair jewellery, flowers, ribbons, hair ties and beads.

## 6. Clothing

| Control | Type | Range / options | Default |
|---|---|---|---|
| Category | Selection | Casual · Smart casual · Formal · Evening · Professional · Athletic/active · Lounge/sleepwear · Swimwear · Traditional and cultural (7.4) | Casual |
| Top, bottom, one-piece, outerwear | Selection each | A wide library, fitted to the body sliders | Plain top |
| Fit | Slider | 0–100 (fitted to relaxed) | 50 |
| Sleeve length, hem length, neckline | Sliders or selections | | Medium |
| Colour and pattern | Colour wheel plus swatches, plus a pattern selection | Solid · Stripes · Florals · Check · Batik/wax print · Ikat · Plaid · Spots | Solid |

- Show clothes in sensible groupings, not by region, so that a woman is never steered to "her" clothes.
- **Traditional garments** (sari, salwar kameez, kimono, hanbok, ao dai, kente, dashiki, boubou, kaftan, abaya, dirndl, huipil and many more) are drawn accurately and named correctly, with the right fastenings and drape. **Flag every garment for review** (section 11). When in doubt, leave it out until it can be done properly.
- Do not tie patterns to a single group; where a pattern is culturally specific (for example kente, tartan, ikat), name it and credit its origin.

## 7. Accessories

### 7.1 Jewellery

Earrings (stud, hoop, drop, cuff), necklaces (chain, pendant, choker, beaded, statement), bracelets, bangles, rings, anklets, brooches and pins, nose and body jewellery. Each has a metal/colour selection and a size slider.

### 7.2 Eyewear

Glasses (prescription frames in many shapes, readers, half-moon, cat-eye, round, rectangular), sunglasses. Frame colour, lens tint and a thickness slider. A woman who wears glasses, hearing aids or other devices can see them on her avatar from the start.

### 7.3 Bags and carried items

Handbag, tote, backpack, clutch, crossbody, market basket, shopping trolley, water bottle, yoga mat. Colour and size.

### 7.4 Head coverings and traditional headwear

**Highest-sensitivity category. Do not build any of these without review by women who wear them** (section 11).

| Item | Variations to model | Notes |
|---|---|---|
| **Hijab** | Several wrap styles, several fabrics, how much neck/ears show | Shown as a worn garment, not a costume. Never pair with sparkle effects that could read as mockery without review |
| **Headwraps** | Many regional tying styles (for example gele, duku and other traditional wraps), fabric patterns, height | Name each style correctly and credit the region |
| **Turbans** | Fashion turban and the Sikh *dastar* are different things. Do not combine them under one label | Do not offer the dastar as a generic hat. Consult Sikh women |
| **Dupatta or chunni, veil, mantilla** | Draped over head, shoulder or both | |
| **Jewish headcoverings** | Tichel, snood, hat, wig | Consult Jewish women |
| **Headscarf, bandana, bonnet, hat** | Everyday options | |
| **Crown, flower crown, tiara** | Decorative | |

- Hair controls (section 5) stay available under a covering, but the covering may hide the hair; say so in the UI.
- A woman can always choose none. **The app never suggests a head covering** from her heritage, country or any other data.
- Each covering needs its own fit logic (face shape, ears, hairline), not a flat overlay.

## 8. The growing accessory (stars)

The gamification system gives every avatar a **star holder** that gathers one gold star per badge tier earned (up to 9), plus shimmer and sparkle from level and XP.

- v1 offers a tiara or a belt only. That does not work for every look: a tiara over some head coverings may be inappropriate, and a belt is not visible with some outfits.
- v2 offers a **neutral star holder** the woman chooses, with one that always works: a **brooch or pin**, a **necklace**, a **bracelet or bangle**, a **sash**, a **belt**, a **tiara/crown**, a **hair clip row**, or a **bag charm**. Default to the brooch, which works with any outfit or covering.
- If she picks a look where her chosen holder is hidden, show the stars on a fallback holder rather than hiding her progress.
- Sparkle and shimmer are **overlays on top of whatever she built**, never changes to her features or skin.

## 9. Custom photo upload (alternative to the builder)

Women may skip the builder and upload a photo.

| Aspect | Specification |
|---|---|
| Entry | "Use my own photo" at the top of the builder; reversible any time |
| Input | JPEG, PNG, HEIC, WebP, up to 10 MB. Camera or library |
| Processing | Cropped to a circle in the app. Resized to 512×512. **EXIF and location data stripped on the device** before upload. Re-encoded server side |
| Storage | **Private** storage, accessible only to her. Never public. Never used in the leaderboard, in emails or in anything else |
| Growth layer | A shimmer **frame** around the photo, sparkles around the edge, and the star holder shown as a brooch or badge overlay. Her level and badges still show |
| Alt text | She may add a short description (optional, length-limited), used by screen readers. Otherwise it reads "Your photo, level N, N stars" |
| Deletion | One tap to remove. The file is deleted from storage, not just hidden. It is also deleted on account deletion (cascade) |
| Moderation | If the photo is only ever visible to her, moderation is not needed. **If any later feature shows it to others, it needs automated and human moderation, a report path, and a new consent**. Decide before building any social feature |
| Face recognition | **Never.** No face detection, no biometric processing, no analysis of the photo |
| Legal | A photo of a face is personal data. Add it to the privacy notice (what, why, where stored, how long, how to delete). Review whether it needs its own consent line. Do not collect it by default |

## 10. Accessibility

- **Every control reachable by keyboard and screen reader**, in a logical order, with visible focus.
- **Sliders** have a text label, a **numeric value that is announced**, and **−/+ buttons** as an alternative to dragging (for tremor, motor impairment and switch devices). Steps are small enough for fine control but large enough to reach in a few presses; keyboard `PageUp/PageDown` jump by 10.
- **No colour-only information.** Every swatch has a text name or number. Hair, eye and complexion pickers are all usable without seeing colour (type in a number, or use the −/+ buttons).
- Touch targets at least 44×44 px.
- **Live text summary** of the avatar, updated as she builds ("Round face, deep-set almond eyes, long coily hair, wearing a green sari, with glasses") for screen-reader users, and a **non-visual way to confirm the result**.
- **Reduced motion:** twinkle and shimmer animations stop when the device asks for reduced motion (already true in v1). Provide an in-app toggle too.
- **Contrast:** the editor UI meets WCAG 2.2 AA. Avatar previews on a neutral background, with an optional higher-contrast background.
- **Low vision:** the preview can be enlarged. Text scales to 200% without loss.
- **Cognitive load:** a **Quick** mode (a handful of choices: complexion, hair, clothing) and a **Detailed** mode (everything). Start with Quick. Never require every option. Offer **Undo**, **Reset** and **Randomise** (with the ability to lock a feature).
- **Autosave a draft**, so a long editing session is not lost. Nothing is stored in an account until she presses Save.
- **Performance:** layers drawn as vectors, under 200 KB of assets for the base set, usable on a low-end phone and a slow connection. The editor works offline once loaded.
- **Language:** every label in all five app languages. Colour and feature names must not be translated by machine without review.

## 11. Cultural representation review (flags)

Pay **community consultants and sensitivity readers** for this work. They are reviewers with authority, not a thank-you in the credits. Ask them to review in the design stage (before illustration), after first drafts, and before release. Record who reviewed what and what changed.

| Area | Why it needs review | Who to consult |
|---|---|---|
| Complexion scale and its naming | Colourism, accurate range, avoiding naming that ranks tones | Women across the full range; colour scientists |
| Face feature libraries and "starting looks" | Caricature, one-face-fits-all, "default plus colour change" | Artists and women from each main region our users come from |
| Hair texture pictures, curl model, shrinkage | Accuracy; avoiding hierarchy between textures | Women with straight, wavy, curly, coily and afro-textured hair; stylists |
| Protective and cultural hairstyles (braids, locs, twists, Bantu knots) | Appropriation, correct names, correct construction | Black women and stylists |
| Hijab and other Islamic coverings | Accurate and respectful, not a costume. Style naming. Sparkle effects | Muslim women, from several traditions |
| Sikh dastar | A religious article, not a hat | Sikh women |
| Jewish headcoverings | Variety of practice | Jewish women from several communities |
| Headwraps and regional headdresses | Correct names, regions, tying styles | Women from those regions |
| Traditional garments (all) | Correct cut, drape, patterns, naming, occasion | Women who wear them, by garment |
| Culturally specific patterns (kente, tartan, ikat, batik and others) | Origin, meaning, misuse | Cultural custodians / community reviewers |
| Surgical and body-difference options (mastectomy, scars, stoma, limb difference) | Dignity, accuracy, choice, trauma | Women with lived experience; clinical advice from Pamela |
| Mobility and sensory aids | Accuracy, not stereotype | Disabled women |
| Photo upload and the privacy notice | Special-category and personal data | Data protection adviser |
| Religious items under sparkle and star effects | Whether decoration of a sacred item is appropriate | Each relevant community, per item |

**Rule:** an item is not released until the relevant reviewers have signed off in writing. If reviewers are not yet available, release without it.

## 12. Data model and storage

- One JSON document per avatar, **schema-versioned** (`"v": 2`). Stored on `gamification_profiles.avatar` (already a JSONB column, constrained to be an object).
- Every field is either a **bounded integer** (slider position, clamped on the server) or a value from a **closed list**. No free text, no URLs, no arbitrary hex colours in the document (colours are derived from numbers or from a palette key).
- The API validates strictly and rejects unknown values (as `PUT /api/gamification/avatar` does today). On read, **each field falls back to its default on its own**, so one retired or corrupt option never breaks the rest.
- **Migration from v1:** map the 8 skin tones onto evenly spaced positions of the continuous scale; hair styles and colours map to their nearest v2 equivalents; unknown values fall back to defaults. Never delete a v1 look without a mapping.
- A photo is **not** in this JSON. Only a flag and a private storage path (section 9).
- Account deletion cascades through `profiles(id)`, and the photo file must be removed in the same step.

## 13. Phasing

| Phase | Contents | Gate |
|---|---|---|
| **v1** (built) | 8 skin tones, 6 hairstyles, tiara or belt, growth effects | Done |
| **v1.5** | Continuous complexion with undertone, hair colour wheel, grey slider, streaks, hair clips, glasses and hearing aids, neutral star holders (brooch, necklace) | Complexion and hair review |
| **v2** | Body builds and sliders, face controls (eyes, ears, nose, lips), hair textures and styles, clothing library, jewellery, bags, mobility aids | Face, hair and body review |
| **v3** | Traditional garments and head coverings | Per-item sign-off by reviewers (section 11) |
| **Photo upload** | Section 9 | Privacy notice and legal review |

## 14. Open questions

1. Who are the consultants, how are they found and paid, and what is the budget?
2. Who is the artist (or studio), what is the budget, and which licence terms apply? The brief and acceptance checklist are in section 15.
3. Is a photo ever to be shown to anyone else? If yes, the moderation and consent work grows a lot.
4. Do women need an avatar in the leaderboard at all? Today the answer is no.
5. Does Pamela want any avatar option omitted or reworded for this audience?

## 15. Artist handoff (commissioned art)

Replaces the code-drawn v1 art, which was rejected as too crude (parked 2026-12-05). The data model in section 12 and the growth rules in section 8 do **not** change: the artist supplies pictures, our code chooses and stacks them.

### 15.1 What the artist is making

A **layered, recolourable avatar kit** for adult women, in the Aunty Mel look: warm, friendly, dignified (not childish, not cartoonish-baby, not glamour-model). Reference: `public/logo.png` (hot-pink-to-sunshine "aunty", orchid brush-script "Mel", dry-brush texture). Pieces are drawn separately so any combination works.

### 15.2 Canvas and layer order

- **Artboard:** 240 × 300 units, transparent background (matches the current component, `viewBox="0 0 240 300"`). The app crops the head-and-shoulders area into a circle ring; keep everything important inside a **200-unit-diameter circle centred at (120, 118)**. Body and outfit may run off the bottom edge.
- **Every piece is drawn on the same artboard in the same position**, so pieces align with no code offsets. Provide a template file with head, neck and shoulder guides.
- **Stack, back to front:**
  1. `hair-back` (hair behind head and shoulders)
  2. `body` (neck, shoulders, arms to the frame edge)
  3. `outfit`
  4. `head` (face shape, ears)
  5. `face` (eyes, brows, nose, mouth, optional marks such as freckles or lines)
  6. `hair-front` (fringe, hairline, front strands)
  7. `headwear` (scarves, wraps, other coverings; section 7.4)
  8. `accessory` (tiara or belt; section 15.4)
  9. Sparkles, glow and ring: **drawn by code, not the artist.**

### 15.3 Recolouring contract (so one drawing serves every skin tone and hair colour)

Do not draw one version per skin tone or hair colour. Colour is applied in code from our palettes (`SKIN_HEX`, `HAIR_HEX`, `OUTFIT_HEX` in `src/lib/avatar.ts`, later a continuous scale, section 4.1).

- Group tintable areas with an id: `tint-skin`, `tint-hair`, `tint-outfit`. Inside a group, use **one flat base fill**, plus separate child shapes with ids `shade` and `highlight`. Code fills the base with the chosen colour and derives shade and highlight from it. Do not use gradients, filters, blur, masks or blend modes inside tinted groups.
- Anything **not** to be recoloured (eye whites, lips, teeth, metal, gems, fixed fabric patterns) keeps its own fixed fill.
- Check each piece on **all 8 skin tones and all hair colours** in `avatar.ts` before delivery: shade and highlight must stay readable on the darkest and lightest.

### 15.4 Tiara and belt: the star slots

The growing accessory (section 8) needs **9 star slots**. In each of `accessory/tiara.svg` and `accessory/belt.svg`:

- Draw the piece **with nine empty settings** (sockets or notches) and nothing in them.
- Add nine empty groups `slot-1` … `slot-9` (left to right) whose centre point is the star centre, each containing a single circle sized to the largest star that fits. Code draws the star, or a faint outline for an unearned one, at that point.
- Slots must be **at least 12 units across** at the 240 × 300 scale, so they stay legible on a phone (the v1 belt stars were too small to read).
- Provide the empty-socket look, so a level-1 avatar already shows what she is collecting.

### 15.5 Options to draw (v1 launch set)

Keys are our existing closed-set values; new keys need a code change (list, schema, label in 5 languages), so confirm the list before drawing.

| Layer | Pieces | Notes |
|---|---|---|
| `head` | 3 face shapes (round, oval, heart) | Section 4 lists more; start with these |
| `face` | 6 eye styles, 4 brow styles, 4 nose shapes, 5 mouth styles, optional marks | Mix and match, independent of each other and of skin tone |
| `hair-back` + `hair-front` | `short`, `bob`, `long`, `curly`, `bun`, `wrap`, plus coils, locs, braids and a natural afro (section 5.1) | Each style supplies both layers (an empty file where a layer is not needed) |
| `body` | 3 body shapes | Section 3 |
| `outfit` | 6 tops/dresses in `tint-outfit` | Colours are ours: pink, coral, peach, sun, orchid, plum |
| `headwear` | none at launch unless reviewed | Section 7.4 items are held until **cultural review** (section 11) |
| `accessory` | `tiara`, `belt` | Section 15.4 |

### 15.6 File rules

- **SVG only.** Flat vector paths. No embedded raster images, no text (convert to outlines), no scripts, no external links or fonts, no filters or masks.
- **Brand texture:** one shared dry-brush texture may be supplied as a **separate** overlay layer (SVG pattern or a single compressed PNG), applied by code over the ring and outfit. Do not bake texture into each piece.
- Clean, minimal paths; each file under about 30 KB; ids as in 15.3 and 15.4; layers named as in 15.2.
- **Naming:** `<layer>/<option-key>.svg`, e.g. `hair-back/curly.svg`, `outfit/dress-1.svg`, `accessory/tiara.svg`. Option keys lower-case, hyphenated.
- Deliver the **source file** (Illustrator, Figma or Affinity) as well as the exports.

### 15.7 Brand palette

Sample from the logo, not from memory: pink `#FF66C4`, coral `#EC5473`, peach `#FFA86B`, sunshine `#FFD25A`, orchid `#C86BE8`, deep plum `#6B204F`; star gold `#FFC83D`. Skin and hair colours are natural and are **not** brand colours. Outfit colours must contrast with every skin tone and the cream/blush backgrounds.

### 15.8 Representation brief for the artist

- No single "default" face. The kit must look natural on every skin tone and hair texture, and on women aged roughly 40 to 65.
- No caricature or stereotype in any feature. Face features are **independent of skin tone**: nobody is assigned a nose or eyes because of a heritage. We do not ask for or store race or ethnicity (section 4.6).
- Include varied faces, body shapes, silver and grey hair, and hair textures from straight to tightly coiled.
- Nothing in the art implies a specific religion or culture unless it is in `headwear`, which goes through section 11 review before release.

### 15.9 Licence and ownership (decide with the artist before work starts)

- Written assignment of copyright (or an exclusive, perpetual, worldwide licence) for use in the app, marketing and any future platform, including modification by us.
- Artist confirms the work is **original and not generated by AI**, and not traced from third-party art.
- Credit and portfolio-use terms agreed in writing. Get legal confirmation of the contract wording; this note is not legal advice.

### 15.10 Acceptance checklist (we check on delivery)

- [ ] Every piece aligns on the shared artboard with no offsets, in all combinations (spot-check at least 30 random ones)
- [ ] Readable and attractive on all 8 skin tones and every hair colour
- [ ] Tintable groups follow 15.3; nothing else changes colour
- [ ] Nine slots on tiara and belt, each at least 12 units, empty by default
- [ ] Legible at 64 px wide (leaderboard size) and at 190 px (profile card)
- [ ] All files pass an SVG check (no raster, text, script, filter, mask or external reference) and are within the size limit
- [ ] Cultural review (section 11) done for any `headwear` and for the face set
- [ ] Source files and licence paperwork received

### 15.11 What we build once the art arrives

1. A **manifest** (`layers.json`) listing each layer's option keys and files, bundled with the SVGs under `public/avatar/` (or inlined at build).
2. `Avatar.tsx` stacks the chosen files in the order of 15.2 and applies the tints; sparkles, glow, ring and stars stay code-drawn from level, XP and badges, unchanged.
3. `avatar.ts` option lists and schema extended (section 12 versioning); labels added in all 5 languages; avatar UI on `/progress` switched back on (hidden 2026-12-08).
4. A render test that every manifest file exists and every combination renders, plus the acceptance spot-check.

### 15.12 Short brief to send the artist

> We are building a customisable avatar for a menopause wellness app (Aunty Mel) used by women roughly 40 to 65. We need a layered, recolourable vector kit: head, face features, hair (many textures, front and back layers), body, outfits, plus a tiara and belt with nine empty star settings. Everything is drawn on one 240 × 300 artboard so pieces stack without offsets; skin, hair and outfit are single flat fills we recolour in code. Style: warm, friendly, dignified, with the dry-brush warmth of our logo (attached) and its pink, coral, peach, sunshine, orchid and plum palette. Full requirements, layer order, naming and acceptance checklist are in section 15 of the attached spec. Original, hand-made work only (no AI generation), with copyright assigned to us. Please quote per piece and as a full kit, with a timeline and revisions included.
