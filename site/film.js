// Built from src/film.ts by build.ts; edit that file, not this one.
// The pinned film: frames of the scene (a relay, the switch, the second relay) drawn on a canvas as the
// section scrolls past, with the step under each instrument lit when the film reaches it. Without the
// frames, or with reduced motion, the section stays a plain document: the still and the three steps.

                 
                         
                         
                          
                           
                                                                                                
                                    
  

             
                                     
                                         
                                               
                                     
  

/** The film plays over this share of the section's scroll; the rest holds the last frame. */
const PLAYS_OVER = 0.88;

const frameUrl = (pattern        , index        )         => pattern.replace("{n}", String(index + 1).padStart(4, "0"));

/** 0 when the section's top reaches the top of the screen, 1 when its bottom reaches the bottom. */
const progressOf = (section             )         => {
  const box = section.getBoundingClientRect();
  const travel = box.height - window.innerHeight;
  return travel <= 0 ? 0 : Math.min(1, Math.max(0, -box.top / travel));
};

const filmAt = (progress        )         => Math.min(1, progress / PLAYS_OVER);

const frameAt = (film        , count        )         => Math.min(count - 1, Math.round(film * (count - 1)));

/** The last step whose start the film has reached. */
const stepAt = (film        , starts                   )         =>
  starts.reduce((current, start, index) => (film >= start ? index : current), 0);

const draw = (film      , index        )       => {
  const frame = film.frames[index];
  const context = film.canvas.getContext("2d");
  if (frame === undefined || context === null) return;
  context.drawImage(frame, 0, 0, film.canvas.width, film.canvas.height);
};

const show = (film      , progress        )       => {
  const at = filmAt(progress);
  draw(film, frameAt(at, film.frames.length));
  film.canvas.closest             ("[data-film]")?.style.setProperty("--pan", at.toFixed(4));
  const step = stepAt(at, film.starts);
  film.steps.forEach((element, index) => {
    element.classList.toggle("is-on", index === step);
    element.classList.toggle("is-done", index < step);
  });
};

const loadFrames = (manifest          )                              =>
  Promise.all(
    Array.from({ length: manifest.count }, (_, index) => {
      const image = new Image();
      image.decoding = "async";
      image.src = frameUrl(manifest.pattern, index);
      return image.decode().then(() => image);
    }),
  );

const play = async (section             , canvas                   )                => {
  const manifest = (await (await fetch("img/film/manifest.json")).json())            ;
  const frames = await loadFrames(manifest);
  if (frames.length === 0) throw new Error("no frames");
  canvas.width = manifest.width;
  canvas.height = manifest.height;
  const film       = { canvas, frames, steps: Array.from(section.querySelectorAll             (".step")), starts: manifest.steps };
  let pending = false;
  const onScroll = ()       => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      show(film, progressOf(section));
    });
  };
  show(film, progressOf(section));
  section.classList.add("is-ready");
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
};

const start = (section             )       => {
  const canvas = section.querySelector                   (".film-canvas");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || canvas === null) {
    section.classList.add("is-static");
    return;
  }
  section.querySelector(".step")?.classList.add("is-on");
  // Fetch the frames only when the section comes near, so the first screen loads light.
  const watcher = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watcher.disconnect();
      play(section, canvas).catch(() => section.classList.add("is-static"));
    },
    { rootMargin: "150% 0px" },
  );
  watcher.observe(section);
};

/** A copy button copies its data-copy text, or the text of the element data-copy-from names. */
const wireCopy = (button                   )       => {
  const label = button.textContent ?? "";
  button.addEventListener("click", () => {
    const from = button.dataset["copyFrom"];
    const text = from === undefined ? (button.dataset["copy"] ?? "") : (document.getElementById(from)?.textContent ?? "");
    navigator.clipboard
      .writeText(text)
      .then(
        () => {
          button.dataset["state"] = "done";
          button.textContent = "Copied";
        },
        () => {
          button.dataset["state"] = "error";
          button.textContent = "Select and copy";
        },
      )
      .finally(() => {
        window.setTimeout(() => {
          delete button.dataset["state"];
          button.textContent = label;
        }, 2000);
      });
  });
};

const section = document.querySelector             ("[data-film]");
if (section !== null) start(section);
document.querySelectorAll                   ("button[data-copy], button[data-copy-from]").forEach(wireCopy);
