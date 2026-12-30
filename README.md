# Embervault

A mobile-first game-lobby **UI concept** with a real-time 3D core, built with no libraries and no build step.

- **3D hero:** one WebGL2 fragment shader (sphere-traced octahedron plus three orbiting rings, studio-light reflections, ember sparks). It follows the pointer and reacts to actions.
- **Palette:** ember orange + ice teal on near-black.
- **Pages:** Home, Lobby (search and category filters, tilt-3D cards), Wallet (3D vault card), Level (XP ring and perks), sign-in sheet.
- **Mobile first:** bottom tab bar, safe-area padding, snap-scroll rails, 3D at reduced resolution on phones, `prefers-reduced-motion` respected.

> All data is sample data. There is no backend, no payments and no real accounts. The "wallet" is a local demo balance kept in your browser's localStorage.

## Run

```bash
python3 -m http.server 8080   # or any static server
# open http://localhost:8080
```

ES modules need a server (opening `index.html` as a file will not work).

## Structure

```
index.html
css/styles.css
js/gl.js     WebGL2 shader hero
js/app.js    router, views, demo state
```

## Licence

MIT. See `LICENSE`.
