# For Sidra · A Birthday Among the Stars

A starry-night galaxy birthday surprise. Twinkling starfield, moonlit silver cake, candles she blows out with her real breath (mic) or a tap, then a typewriter love letter under a shower of shooting stars.

Pure HTML + CSS + JavaScript. No build step. No dependencies.

---

## Personalize it (3 spots, all in `script.js` at the top)

```js
const HER_NAME    = "Sidra";
const ANNIVERSARY = new Date("2026-04-13T00:00:00");
const BIRTHDAY    = new Date("2026-06-23T00:00:00");
```

Then the letter itself — also at the top of `script.js`:

```js
const LOVE_LETTER = `your words here, keep the backticks…`;
```

That's it. Page title, headings, and counter update automatically.

---

## Test locally (mic needs `localhost`, not `file://`)

From the project folder:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000` in Chrome or Safari. The microphone will ask for permission — grant it, then blow at the screen.

> Opening `index.html` by double-clicking will work for everything **except** the microphone. The browser only grants mic access over `https://` or `http://localhost`.

---

## Deploy to GitHub Pages

1. Create a public GitHub repo (suggested name: something innocuous like `night-sky` so she can't easily stumble across it).
2. From the project folder:
   ```bash
   git init
   git add .
   git commit -m "for Sidra"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save**.
4. Wait ~30 seconds. Your site will be live at:
   `https://<your-username>.github.io/<repo-name>/`
5. Send her the link the night of June 23rd. 🌙

GitHub Pages serves over `https://` automatically, which is exactly what the microphone needs.

---

## What happens on screen

1. Soft intro veil: "For Sidra · on the night of June 23, 2026" + a single **Open your gift** button.
2. The veil fades. Starfield twinkles. Moon glows. Counter shows how many days you've been together.
3. A three-tier silver-pearl cake sits centered with 5 lit, flickering candles.
4. Prompt appears: *close your eyes, make a wish… and blow.*
5. She blows — candles extinguish one by one (with smoke puffs). If mic is denied, she can tap each candle.
6. Last candle out → the sky bursts with shooting stars, a soft chime plays, and the typewriter letter fades in.
7. **Replay the night** button at the end so she can do it again.

Everything is procedural — no audio files, no images, nothing to host besides the three text files. Repo stays tiny.

---

## Browser support

- Chrome, Edge, Safari (desktop + iOS), Firefox: ✅
- Mic input on iOS requires Safari 14.5+ and `https://`.
- Reduced-motion users automatically get a calmer version (flame doesn't flicker, no shooting stars).

---

Made with care.
