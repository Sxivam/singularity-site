# KC Billions site: notes for Claude

The public site for KC Billions (called Singularity until 11 Dec 2026), by Shivam Meet and Aden Gomes. It teaches founders AI-enabled distribution. Live at https://kc-billions.vercel.app. Either founder may be the person you are working with.

**This repo is public.** Never commit tokens, `.env` files, enquiry data, or internal plans here.

## How it is built

Static, no build step: `index.html`, `styles.css`, `app.js`. One serverless function, `api/inquire.js`, saves the contact form to a private Vercel Blob store.

Page order: black-hole scroll intro, memo, node map (`#map`), what we teach, founder cards, resources (`#resources`, cards link to KC Founder Files at https://kc-founder-files.vercel.app), FAQ (`#faq`), contact form (`#cross`).

- **Node map:** the `graph()` function in `app.js`. Canvas 2D, driven by scroll. 617 dots start grey and light up across 5 stages. The counter, bar, legend and the "See where you started" button all read from it.
- **Fonts:** main face is the Apple system stack (`--display`, `--body`). Accent face is Doto (`--accent`), tuned with tight negative letter and word spacing. Caveat (`--hand`) is only for the footer doodles.
- **Motion:** the site ignores the OS "reduce motion" setting on purpose and has its own toggle (localStorage `motion`, `html.still`).

## Preview locally

```bash
python3 -m http.server 4173
```

Open http://localhost:4173. The contact form will not save locally: `/api/inquire` only runs on Vercel.

## Deploying

This repo is connected to Vercel.

- **A push to `main` goes live** on the production URL within about a minute.
- **A push to any other branch** gets its own preview URL. Vercel posts it on the commit and on the pull request.

So: work on a branch, check the preview, then merge to `main`. No Vercel login or token is needed. Do not ask for one.

## House rules

- **Never use Instrument Serif.** Unbounded was also rejected.
- **Do not swap the accent font on your own.** Render 4 or 5 options as an image, let Shivam choose, then apply it. Doto was chosen that way.
- Keep the Apple system stack as the main face.
- Founder claims stay as worded: "133.5K followers in 100 days" (Shivam), "50K followers in 50 days" (Aden). No view counts or top-reel stats.
- No invented testimonials, client names or numbers.
- Names of people who enquire never go on the page.
- No personal email addresses on the page.
- The node map should be obvious at a glance to someone who has never seen it.

## Do not break

- `googledc8fb1cbede769bb.html` is the Google Search Console ownership file. Deleting or renaming it loses verification.
- `robots.txt`, `sitemap.xml`, the canonical link, the Open Graph tags and the JSON-LD block in `index.html`. Lighthouse SEO was 100 on 29 Nov 2026. If the domain changes, all of these change together.
- The hidden `company_url` field in the form must stay hidden and empty.
- `.env*` and `.vercel/` stay out of git. `CLAUDE.md` and `README.md` are listed in `.vercelignore` so they are not served on the site.

## Known gaps

- Only checked in headless Chrome at 1440x900 and 390x844. Not checked in Safari or on a real phone.
- Google had not indexed the site as of 29 Nov 2026. The sitemap is submitted.
- Enquiries are stored, with no email alert yet.
- Lighthouse accessibility is 97: the unlit memo words fail contrast on purpose.
- `assets/shivam.jpg` and `assets/aden.jpg` are the old originals. The page uses the `.webp` files.
