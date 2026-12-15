# Mahabharat Family Tree (Mahābhārata Vaṃśāvalī)

**Live: https://sankar326.github.io/mahabharat-family-tree/**

A free, interactive **Mahabharata family tree**: explore 80+ characters across 14 generations, from Shantanu and Bhishma through the **Pandavas**, **Kauravas**, Yadavas and Panchalas to Parikshit and Janamejaya. Pan, zoom, search, and tap anyone to see their parents, spouses, siblings, children and a short bio. Available in 14 languages with optional background music.

Topics: mahabharata, mahabharat family tree, vamshavali, genealogy, pandavas, kauravas, kuru dynasty.

Built with **React + TypeScript + Vite**, hosted on GitHub Pages.

## Features

- **Progressive Disclosure ("Simple First, Expand on Demand")**:
  - **Core Epic**: Opens cleanly with the 20 central figures from Śāntanu to Parīkṣit so the main conflict is immediately clear.
  - **4 Story Chapters**: Step through *1. Lunar Origins*, *2. The Vow & Niyoga*, *3. Kurukṣetra Era*, and *4. Heirs & Restoration* with guided narration.
  - **Full Dynasty (61 figures)**: Explore the entire interconnected genealogy with house filters, or reveal extended relatives directly from any character's Inspector panel (`+ Reveal in chart`).
- **Focus + Context**: Selecting any figure defaults to **Direct Family (1-Hop)** highlighting—lighting up only their parents, spouses, siblings, and children—with a 1-click toggle to **Full Bloodline**.
- **Lineage Semantics**: Distinguishes **Birth Lineage**, **Divine Boon** (e.g., Sūrya → Karṇa, Indra → Arjuna), **Niyoga** (Vyāsa → Dhṛtarāṣṭra, Pāṇḍu, Vidura), **Adoptive / Legal Parentage**, and **Marriage Alliances**.
- **Interactive Exploration**:
  - Click any card to open the genealogical inspector.
  - **Isolate Lineage** mode dims unrelated branches to highlight all ancestors, descendants, spouses, and siblings of the selected figure.
  - Search by English name, Devanagari script, or epithet, and filter by dynastic house.
  - Shareable URL deep links (`#character=arjuna`).
- **Accessibility & Theme Support**:
  - Chronological **Directory** modal (`<dialog>`) for full keyboard and screen-reader navigation.
  - Automatic and toggleable **Midnight Dark** / **Parchment Light** themes, `prefers-reduced-motion` support, and a Pause/Resume celestial motion control.

## Local Development

```bash
npm install
npm run dev
```

### Testing & Production Build

```bash
npm test
npm run build
npm run preview
```

## Deploying to GitHub Pages

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and uses `base: './'` in `vite.config.ts` so assets resolve cleanly under any `https://<username>.github.io/<repo>/` URL.

1. Push the repository to GitHub on the `main` branch.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Every push to `main` (or manual workflow dispatch) will run `npm test`, `npm run build`, and publish `dist/` to GitHub Pages automatically.
