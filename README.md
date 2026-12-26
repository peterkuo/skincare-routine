# Skincare Routine

An offline-first AM/PM skincare layering planner, skin cycling scheduler, and active ingredient conflict checker — with zero login, zero ads, and zero tracking of your products.

Live site (pending GH Publisher): https://peterkuo.github.io/skincare-routine/

## Features

- **AM / PM Routine Builder**: Order steps thin-to-thick (`Cleanser → Toner → Acid/Exfoliant → Serum → Eye/Spot → Moisturizer → Facial Oil → SPF`), track daily checkmarks, pause or reorder products, and undo deletions.
- **Instant Conflict Detection**: Flags conflicting active ingredients across **different** products in the same slot (e.g., Retinoid + AHA/BHA, Retinoid + Benzoyl Peroxide, Pure Vitamin C + Retinoid/Acids, Copper Peptides + Direct Acids) and suggests one-tap fixes (AM/PM split, pause, or Skin Cycling). Also warns when actives are scheduled without daytime SPF.
- **Skin Cycling Planner**: Classic 4-night, Gentle 5-night, and Active 3-night rotation schedules with a 14-day view, manual day overrides, and automatic tonight recommendations.
- **Ingredient Library & Pair Checker**: Check compatibility between any two of 16 common active categories, search/filter notes, and add ingredients straight to your routine.
- **Backup & Restore**: Export/import your routine as JSON anytime. All data stays strictly in your browser (`localStorage`).
- **Bilingual Beta UI**: Full English and Traditional Chinese (`zh-TW`) interface with automatic detection and manual override inside Help (`?`).

> **Disclaimer:** Skincare Routine provides general cosmetic layering guidance only and is not medical advice. For prescription treatments (such as tretinoin or isotretinoin), always follow your dermatologist's instructions.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/skincare-routine/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and routine data. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes work offline after the first load.

With the page focused, press `Ctrl+S`, `⌘S`, or click **? → Download offline HTML** to save a standalone single-file copy. The saved HTML stays fixed on that version even online.

For iPhone and iPad, use Safari's Share menu → **Add to Home Screen** (turn on "Open as Web App" if shown). For Android phones and tablets, open Chrome's menu (⋮) → **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open `http://127.0.0.1:4173/`. Rebuild icons only if changing artwork via `node tools/icons.mjs`. All 18 localized directory names are defined in `tools/directory-names.json`.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
