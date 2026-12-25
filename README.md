# Talk Lotto

A colourful conversation game for practising English and Spanish. Draw a numbered ball, watch the lottery machine mix and release it, then answer the revealed question.

- 480 conversation topics (240 English, 240 Spanish)
- CEFR levels A1, A2, B1, B2, C1 and C2: 40 questions per language and level
- Two optional follow-up questions per topic
- Independent shuffled decks; no repetitions until a language-level deck is exhausted
- Custom speaking timer, pause, reset and optional sound
- Responsive interface in English and Spanish, reduced-motion support

[Open Talk Lotto](https://speaking-room-english.peakedtapioca5.chatgpt.site)

## Run locally

Open `index.html` in a modern browser. No installation, build step, backend or API key is needed. The language, level, timer duration and sound preference are stored locally in the browser.

## Publish with GitHub Pages

These files can be served directly as a static site from the repository root. In Settings → Pages, select **Deploy from a branch**, choose `main` and `/ (root)`, then save.

## Files

- `index.html` — layout and illustrated SVG lottery machine
- `style.css` — layout, visual styling, and animations
- `app.js` — shuffled decks, animation, language selection, and timer
- `topics.js` and `english-extra-topics.js` — English question bank
- `spanish-topics.js` — Spanish question bank
