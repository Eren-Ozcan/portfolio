# Project status — Eren Özcan Portfolio

This file tracks what's been done and what's left on the portfolio site. Work can resume from here even after a conversation/session ends.

## Done

- [x] Static site built: `index.html`, `style.css`, `script.js`
- [x] Sections: hero, projects, writing, open source, contact/footer
- [x] Light/dark theme toggle (remembered via localStorage)
- [x] CV added: `assets/Eren_Ozcan_CV.pdf`, download link placed in hero/nav/contact sections
- [x] Git repo created and pushed to GitHub: https://github.com/Eren-Ozcan/portfolio (public)
- [x] First redesign: bento grid, gradients, scroll-reveal animations (replaced on 2027-01-01, see below)
- [x] Real info from the CV (`Eren_Özcan_CV (2).pdf`) read and worked into the site:
  - Hero: real title (Junior Game Developer · Gameplay Programmer), real summary, real skills, real GitHub/LinkedIn/email links
  - New "Experience" section added: Etki-Academy (VR Developer), Safir Yazılım (SAP ABAP Intern), BLC Communication (Cloud Engineering Intern), Kocaeli University (Software Dev Intern)
  - Projects: real project "Cosmic Rumble" (github.com/Eren-Ozcan/CosmicRumble) + a card linking to the GitHub profile; placeholder projects removed
  - "Open Source" section removed (no published package in the CV), replaced with a real "Education" section (Kocaeli University, BS Information Systems Engineering)
  - Writing section's placeholder titles updated to match real areas of expertise (still marked "coming soon" — no real posts yet)
- [x] Hero scene: sky, clouds and a configurable rainbow behind the avatar (cloud shapes redrawn on 2027-01-01)
- [x] CV updated (`assets/Eren_Ozcan_CV.pdf`, from the current PDF on Desktop): the Etki-Academy VR Developer role now shows as finished (April 2023 – April 2025, not "Present"), description switched to past tense — the TR/EN i18n strings (`script.js`) and the default text in `index.html` were both updated
- [x] Projects section refreshed (2026-12-25): 14 project cards with in-game screenshots, status labels, and Google Play / browser demo / repo links; Reefy and Çengel Bulmaca now show their real stack (TypeScript, not Godot)
- [x] Redesign (2027-01-01): own cloud shapes and rainbow settings, one accent colour, Rubik + Source Sans 3, no bento grid, pills or reveal animation; four featured projects and a plain list for the rest
- [x] Texts rewritten in both languages (2027-01-01). The gravity article now matches the game's code, and the AI security articles link to their sources
- [x] CV: three Cosmic Rumble bullets corrected to match the code (2027-01-01)

## To do

### Content (remaining placeholders)
- [ ] Writing section: three posts are published; three more are named in the "Next up" sentence
- [ ] The phone number from the CV was deliberately left off the site (spam risk) — can be added to the contact section if wanted
- [ ] Small school projects on GitHub (kulup-yonetim-sistemi, parking-automation, svelte-calendar-app, KOUAI_YapayZeka_Python, etc.) are not featured
- [ ] CV (`assets/Eren_Ozcan_CV.pdf`, June 2026) lists only Cosmic Rumble under projects

### Domain + Cloudflare Pages deploy
- [x] Domain purchased: `erenozcan.dev`, via Spaceship
- [x] Cloudflare account created (signed in with GitHub)
- [x] Nameservers switched to Cloudflare's on Spaceship: `luke.ns.cloudflare.com`, `stevie.ns.cloudflare.com`
- [x] Cloudflare Pages project created: project name `erenozcan-portfolio` (since `portfolio` was taken), access on GitHub granted only to the `Eren-Ozcan/portfolio` repo
  - Framework preset: None
  - Build command: empty
  - Build output directory: /
  - First deploy to `erenozcan-portfolio.pages.dev` succeeded
- [x] Custom domain connected to the Pages project (`erenozcan.dev`), DNS propagation complete — site is now reachable at `https://erenozcan.dev`

## Notes
- GitHub-connected Cloudflare Pages was chosen as the deploy method (automatic redeploy on every `main` push)
- GitHub CLI is already authenticated against the `Eren-Ozcan` account
- See `README.md` for detailed deploy steps too
- Cloudflare Pages project name is `erenozcan-portfolio` (fallback pages.dev address: `erenozcan-portfolio.pages.dev`), live domain: `erenozcan.dev`
