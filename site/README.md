# The Elserelay site

One static page, `index.html`, and its `privacy.html`, with `fonts.css`, `tokens.css`, `site.css` and
`film.js`. No framework and no build step beyond the script. The fonts (Newsreader, Inter, IBM Plex
Mono, all OFL) are self-hosted in `fonts/` as Latin and Latin Extended woff2, so the page makes no
third-party request; keep it that way, `privacy.html` says so.

It is served at https://elserelay.com from the Vercel project `elserelay-landing`, which is linked
to this repository with `site/` as its root directory and no build command. A push to `main` deploys
production by itself, usually within a minute; a push to any other branch gets a preview deployment.
There is nothing to redeploy by hand: if a change does not show up, look at the commit's status on
GitHub, where Vercel reports the deployment and links its log. `www.elserelay.com` redirects to the
apex; DNS is at Porkbun.

`vercel.json` serves `https://elserelay.com/install.md` (and `/install`) straight from
`docs/agent-install.md` on `main`, so the line in the hero stays short and the doc has one source.

- `film.js` is built from `src/film.ts`: `node site/build.ts` from the repository root strips the
  types with Node alone.
- `img/film/` holds the frames of the scene: a relay (the sending session), a knife switch (the
  broker and its rules) and a second relay (the receiving session), joined by copper wire. They are
  drawn on a canvas as "How a message travels" scrolls past. `manifest.json` gives the frame count
  and, in `steps`, the fraction of the film where each step starts (the moment its instrument acts).
  On a phone the scene is wider than the screen and pans with the signal. Without the frames, or
  with reduced motion, the section is the still and the three steps.
- The scene and the film were generated with fal: Nano Banana Pro for the still, MiniMax H3 Max
  image to video (10 s) from that still for the film, then the ByteDance video upscaler (2x, to
  2684x1536). H3 won against two Kling v3 Pro takes of the same prompt: Kling warped a relay or
  left the knife switch half open. The poster (`img/scene-*.jpg`) is the film's first frame, so
  nothing jumps when the frames take over. New frames from a clip:
  `ffmpeg -i clip.mp4 -vf "select='not(mod(n\,3))',setpts=N/TB,scale=1920:1098:flags=lanczos" -fps_mode vfr -c:v libwebp -quality 74 site/img/film/%04d.webp`,
  then update `count`, `width`, `height` and `steps` in `manifest.json`.
- Paper, ink and type follow Elsewire's tokens, so the two read as one family; the accent is
  verdigris instead of copper.

Preview it with any static server, for example `python3 -m http.server --directory site`.
