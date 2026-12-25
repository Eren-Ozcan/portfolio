# Eren Özcan — Portfolio

[![Live Site](https://img.shields.io/badge/live-erenozcan.dev-8b5cf6?style=flat-square)](https://erenozcan.dev)
[![Cloudflare Pages](https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-f38020?style=flat-square&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![No framework](https://img.shields.io/badge/stack-HTML%20%2F%20CSS%20%2F%20JS-333?style=flat-square)](#)

Personal portfolio for **Eren Özcan** — Junior Game Developer & Gameplay Programmer (Unity, Unreal Engine, VR). Plain HTML/CSS/JS, no framework, no build step.

**🔗 erenozcan.dev**

![Site preview](assets/readme-preview.jpg)

## Features

- Bilingual (TR/EN) with instant client-side language toggle
- Light/dark theme toggle
- Interactive rainbow hero configurator (canvas, draggable, saved settings)
- Sections: Experience, Projects, Writing, Education, Contact
- Project cards with in-game screenshots, a status label, and links to Google Play, browser demos and repos
- No dependencies beyond Google Fonts — loads fast, no build pipeline

## Running locally

Just open `index.html` in a browser, or serve it:

```
npx serve .
```

## Adding a project card

1. Put an in-game screenshot in `assets/projects/<slug>.webp`: 816x480 for a normal card, 1360x680 for the large one. Store artwork does not belong in this repo.
2. Copy a `bento-card has-media` article in `index.html`.
3. Add the `proj.desc…` and `proj.alt…` strings to both languages in `script.js`; the status labels are the `proj.status.*` keys.

## Deploy (Cloudflare Pages)

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git
2. Select this repo
3. Build settings: **Framework preset: None**, **Build command:** empty, **Build output directory:** `/`
4. Every push to `main` triggers an automatic redeploy

Static assets are versioned via `?v=N` query strings on `style.css`/`script.js`, paired with `Cache-Control: no-cache, must-revalidate` in `_headers` — bump the version on every deploy that changes either file.

## Custom domain

Cloudflare Pages project → Custom domains → Set up a custom domain. If the domain is managed in Cloudflare, the DNS record is added automatically.
