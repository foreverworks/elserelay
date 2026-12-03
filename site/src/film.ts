// The pinned film: frames of the relay closing, drawn on a canvas as the section scrolls past,
// and the step beside it that matches. Without frames, or with reduced motion, the section stays a
// plain document (the poster still and the three steps one under the other).

type Film = {
  readonly section: HTMLElement;
  readonly canvas: HTMLCanvasElement;
  readonly steps: readonly HTMLElement[];
  readonly dots: readonly HTMLElement[];
  readonly frames: readonly HTMLImageElement[];
};

type Manifest = { readonly count: number; readonly width: number; readonly height: number; readonly pattern: string };

const frameUrl = (pattern: string, index: number): string => pattern.replace("{n}", String(index + 1).padStart(4, "0"));

/** Where the section is: 0 when its top reaches the top of the screen, 1 when its bottom reaches the bottom. */
const progressOf = (section: HTMLElement): number => {
  const box = section.getBoundingClientRect();
  const travel = box.height - window.innerHeight;
  return travel <= 0 ? 0 : Math.min(1, Math.max(0, -box.top / travel));
};

/** The film runs over the first 85% of the scroll, so the last frame holds while the last step is read. */
const frameAt = (progress: number, count: number): number => Math.min(count - 1, Math.round((Math.min(progress / 0.85, 1)) * (count - 1)));

const stepAt = (progress: number, count: number): number => Math.min(count - 1, Math.floor(progress * count));

const draw = (film: Film, index: number): void => {
  const frame = film.frames[index];
  const context = film.canvas.getContext("2d");
  if (frame === undefined || context === null || !frame.complete || frame.naturalWidth === 0) return;
  context.drawImage(frame, 0, 0, film.canvas.width, film.canvas.height);
};

const show = (film: Film, progress: number): void => {
  draw(film, frameAt(progress, film.frames.length));
  const step = stepAt(progress, film.steps.length);
  film.steps.forEach((element, i) => element.classList.toggle("is-on", i === step));
  film.dots.forEach((element, i) => element.classList.toggle("is-on", i <= step));
};

const loadFrames = (manifest: Manifest): Promise<HTMLImageElement[]> =>
  Promise.all(
    Array.from({ length: manifest.count }, (_, i) => {
      const image = new Image();
      image.decoding = "async";
      image.src = frameUrl(manifest.pattern, i);
      return image.decode().then(() => image);
    }),
  );

const start = async (section: HTMLElement): Promise<void> => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = section.querySelector<HTMLCanvasElement>(".film-canvas");
  if (reduced || canvas === null) {
    section.classList.add("is-static");
    return;
  }
  let manifest: Manifest;
  try {
    manifest = (await (await fetch("img/film/manifest.json")).json()) as Manifest;
  } catch {
    section.classList.add("is-static");
    return;
  }
  canvas.width = manifest.width;
  canvas.height = manifest.height;
  const film: Film = {
    section,
    canvas,
    steps: Array.from(section.querySelectorAll<HTMLElement>(".step")),
    dots: Array.from(section.querySelectorAll<HTMLElement>(".film-progress li")),
    frames: await loadFrames(manifest).catch(() => []),
  };
  if (film.frames.length === 0) {
    section.classList.add("is-static");
    return;
  }
  let pending = false;
  const onScroll = (): void => {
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

/** The copy button: copies its data-copy text, says so for two seconds, and says when it could not. */
const wireCopy = (button: HTMLButtonElement): void => {
  const label = button.textContent ?? "";
  button.addEventListener("click", () => {
    const text = button.dataset["copy"] ?? "";
    navigator.clipboard.writeText(text).then(
      () => {
        button.dataset["state"] = "done";
        button.textContent = "Copied";
      },
      () => {
        button.dataset["state"] = "error";
        button.textContent = "Copy failed, select the text";
      },
    ).finally(() => {
      window.setTimeout(() => {
        delete button.dataset["state"];
        button.textContent = label;
      }, 2000);
    });
  });
};

const film = document.querySelector<HTMLElement>("[data-film]");
if (film !== null) {
  // Show the first step at once; the frames arrive after.
  film.querySelector(".step")?.classList.add("is-on");
  void start(film);
}
document.querySelectorAll<HTMLButtonElement>("button[data-copy]").forEach(wireCopy);
