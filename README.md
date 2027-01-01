# Eren Özcan, portfolio

[![Live Site](https://img.shields.io/badge/live-erenozcan.dev-0a5fa8?style=flat-square)](https://erenozcan.dev)
[![Cloudflare Pages](https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-f38020?style=flat-square&logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![No framework](https://img.shields.io/badge/stack-HTML%20%2F%20CSS%20%2F%20JS-333?style=flat-square)](#)

My personal site. Plain HTML, CSS and JavaScript, no framework and no build step.

![Site preview](assets/readme-preview.jpg)

## Features

- Turkish and English, switched in the browser
- Light and dark theme
- A rainbow you can change; the browser remembers your settings
- Projects with in-game screenshots and links to Google Play, browser demos and repos
- Google Fonts is the only outside dependency

## Running locally

Just open `index.html` in a browser, or serve it:

```
npx serve .
```

## Adding a project

1. Put an in-game screenshot in `assets/projects/<slug>.webp`: 816x480, or 1360x680 for the large one at the top. Store artwork does not belong in this repo.
2. Copy a row of `project-list` in `index.html`.
3. Add its `proj.meta…`, `proj.desc…` and `proj.alt…` strings to both languages in `script.js`.

## Deploy (Cloudflare Pages)

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git
2. Select this repo
3. Build settings: **Framework preset: None**, **Build command:** empty, **Build output directory:** `/`
4. Every push to `main` triggers an automatic redeploy

Static assets are versioned via `?v=N` query strings on `style.css`/`script.js`, paired with `Cache-Control: no-cache, must-revalidate` in `_headers`. Bump the version on every deploy that changes either file.

## Custom domain

Cloudflare Pages project → Custom domains → Set up a custom domain. If the domain is managed in Cloudflare, the DNS record is added automatically.
