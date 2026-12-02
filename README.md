# Quantum Observatory

An interactive 3D journey through 20 core concepts of quantum physics, built for university students. Each station pairs a live simulation with a narrated tour from Professor Phi, maths at three depths (intuitive, undergraduate, advanced), a misconceptions section and a checkpoint quiz.

## Stations

| # | Station | Status |
|---|---------|--------|
| 5 | [The double-slit experiment](stations/05-double-slit/) | Prototype |

The other 19 stations are planned across five acts: cracks in classical physics, the wave function, strange behaviour, atoms and spin, and the deep end.

## Running it

No build step. Each station is a single self-contained HTML file that loads Three.js from a CDN.

- **In a browser:** open `stations/05-double-slit/index.html` directly, or serve the folder locally with `python3 -m http.server` and visit http://localhost:8000.
- **On GitHub Pages:** Settings → Pages → Deploy from branch → `main` / root. The site root redirects to the current station.

Requires a browser with WebGL. Narration uses the browser's built-in speech synthesis.
