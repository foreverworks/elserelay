# The Elserelay site

One static page: `index.html`, `tokens.css`, `site.css` and `film.js`. No framework and no build
step beyond the script.

- `film.js` is built from `src/film.ts`: `node site/build.ts` from the repository root strips the
  types with Node alone.
- `img/film/` holds the frames of the relay closing, drawn on a canvas as the "How a message
  travels" section scrolls past; `manifest.json` says how many there are. Without the frames, or
  with reduced motion, that section is a plain list under a still.
- The photograph and the film were generated with fal (Nano Banana Pro for the still, MiniMax H3 Max
  for the clip, image to video from the still). To make new frames from a clip:
  `ffmpeg -i clip.mp4 -vf "select='not(mod(n\,2))',setpts=N/TB" -fps_mode vfr -c:v libwebp -quality 74 site/img/film/%04d.webp`,
  then set `count` in `manifest.json`.
- Paper, ink and type follow Elsewire's tokens, so the two read as one family; the accent is
  verdigris instead of copper.

Preview it with any static server, for example `python3 -m http.server --directory site`.
