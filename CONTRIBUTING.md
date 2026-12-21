# Contributing

Thanks for your interest in improving Albor.

## Development setup

```bash
git clone https://github.com/David-Raffo/albor-scape-room.git
cd albor-scape-room
python3 -m http.server 8080 -d public
```

Open <http://localhost:8080>. The game is plain HTML, CSS and JavaScript modules, so there is no build step: reload the page to see changes.

## Before opening a pull request

```bash
npm install
npx playwright install chromium
npm test
npm run test:partida
npm run test:movil
npm run test:mando
```

The full playthrough takes a few minutes because it renders in software.

- Keep pull requests focused on a single change.
- If you change a puzzle, update its hints and `tests/puzles.mjs`.
- Game text is written in Spanish.
- Describe what changed and how you tested it.

## Reporting bugs

Open an issue using the bug report template and include the browser, the graphics card and the room where it happened.
