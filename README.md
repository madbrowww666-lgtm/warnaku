# WarnaKu — Colorblind Fashion & Palette Accessibility Assistant

**See your outfit the way others see it — then check the numbers before you buy.**

Roughly 1 in 12 men and 1 in 200 women live with color-vision deficiency (CVD).
For them, a red top and a green skirt can quietly merge into one brown blur —
and most shopping tools never mention it. WarnaKu answers one narrow question
well: **does this color pair still work when red, green, or blue vision is
missing?**

WarnaKu is a 100% static, offline, client-side web app. No build step, no
framework, no server, no uploads — your photos never leave your device.

## What it does

1. **Outfit builder** — pick a top and a bottom from 16 named garment colors
   (or enter any custom color). A flat outfit figure recolors live.
2. **Three CVD simulations, side by side with normal vision** — the pair is
   rendered under **Protanopia** (no red vision), **Deuteranopia** (no green
   vision), and **Tritanopia** (no blue vision), using the Machado, Oliveira &
   Fernandes (2009) simulation matrices at full severity. Every simulated view
   carries a text caption naming the apparent colors, so the information is
   never locked inside the image.
3. **Photo mode** — photograph a garment (or use the two built-in demo
   garments) and see it under all four views, per pixel. WarnaKu extracts the
   garment's three dominant colors with their percentage share and can apply
   them as the scored outfit pair in one click.
4. **Harmony & Contrast Score (0–100)** — a deterministic score with a plain-
   language verdict ("Great match" / "Risky" / "Clashes") and one explanation
   sentence per component:
   - **Lightness contrast (35%)** — the WCAG contrast ratio between the two
     colors; pairs that differ in lightness stay readable in any vision.
   - **Hue harmony (30%)** — hue distance on the color wheel, scored against
     the classic harmony anchors (analogous, triadic, split-complementary,
     complementary). Near-neutral colors get a fixed mid-high value.
   - **Color-vision safety (35%)** — for each of the three simulations, the
     Lab ΔE (CIE76) distance between the two *simulated* colors, averaged.
     Pairs that collapse into each other under a deficiency score low — this
     is the component that catches the classic brown-vs-olive trap.
   - The same inputs always give the same score. No AI, no randomness, no
     network call.
5. **Clash-free recommendations** — the three best palette partners for your
   chosen top, ranked by color-vision safety and harmony. One click applies a
   recommendation as the bottom.

## Accessibility features

Accessibility is the product, not an afterthought:

- Fully keyboard operable (native radio and color inputs, visible focus).
- A polite `aria-live` region announces the score, verdict, the pair, and all
  three explanations — the score is fully understandable from text alone.
- Text alternatives and apparent-color captions for the outfit figure and
  every simulation panel.
- Skip link, labelled controls, high-contrast text, responsive layout.

## Honest limits

- **Guidance, not a diagnosis.** WarnaKu does not test or diagnose any vision
  condition.
- **Screen colors vary by display.** Fabric in daylight can look different
  from any simulation; treat the score as a strong hint, not a guarantee.
- Simulations model *complete* deficiencies at full severity. Partial
  deficiencies (the more common case) sit between the normal and simulated
  views.
- Dominant-color reading works best on clear, well-lit garment photos.

## How to run

No build step. Serve the folder with any static file server, e.g.:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/
```

Or deploy the folder as-is to any static host (Netlify, GitHub Pages, …).
It also works offline once loaded — the app makes zero network requests.

## Run the tests

The scoring engine (`color.js`) is a pure, deterministic module shared by the
browser and Node:

```sh
node test/score.test.js
```

13 checks cover determinism (50 identical runs), edge cases (identical
colors, black/white), the brown/olive confusion-line trap, a spot-check of
the protanopia matrix, recommendation determinism, and the explanation
sentences.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure: builder, photo mode, method & limits |
| `styles.css` | Warm fashion-editorial theme, responsive, visible focus |
| `color.js` | Pure deterministic color engine (CVD simulation + scoring) |
| `app.js` | UI wiring: pickers, rendering, photo mode, recommendations |
| `test/score.test.js` | Node unit tests for the engine |

## Built for

Hack4Service: AcessHack (Devpost) — Impact & Relevance · Creativity &
Originality · Execution & Functionality · Accessibility & Inclusive Design.
