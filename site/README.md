# The Elserelay site

One static page: `index.html`, `tokens.css`, `site.css` and `film.js`. No framework and no build
step beyond the script.

- `film.js` is built from `src/film.ts`: `node site/build.ts` from the repository root strips the
  types with Node alone.
- `img/film/` holds the frames of the scene: a relay (the sending session), a knife switch (the
  broker and its rules) and a second relay (the receiving session), joined by copper wire. They are
  drawn on a canvas as "How a message travels" scrolls past. `manifest.json` gives the frame count
  and, in `steps`, the fraction of the film where each step starts (the moment its instrument acts).
  On a phone the scene is wider than the screen and pans with the signal. Without the frames, or
  with reduced motion, the section is the still and the three steps.
- The still and the film were generated with fal: Nano Banana Pro for the scene (`img/scene-*.jpg`),
  MiniMax H3 Max image to video (10 s) from that still for the film. New frames from a clip:
  `ffmpeg -i clip.mp4 -vf "select='not(mod(n\,3))',setpts=N/TB,scale=1280:732" -fps_mode vfr -c:v libwebp -quality 72 site/img/film/%04d.webp`,
  then update `count` and `steps` in `manifest.json`.
- Paper, ink and type follow Elsewire's tokens, so the two read as one family; the accent is
  verdigris instead of copper.

Preview it with any static server, for example `python3 -m http.server --directory site`.
