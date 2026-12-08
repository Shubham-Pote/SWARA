import type { Language } from "./companion";

declare const SWARA_STATIC_BUILD: true;

// shortcut: Match the terrace's CommonJS entry while Bun's HTML server bundles Pixi extension imports.
const { Application, Container, Graphics, MeshPlane, Texture } = typeof SWARA_STATIC_BUILD !== "undefined"
  ? await import("pixi.js")
  : require("pixi.js") as typeof import("pixi.js");

export type LookoutScene = {
  setPlaying: (playing: boolean) => void;
  destroy: () => void;
};

const clampUnit = (value: number) => Math.max(0, Math.min(1, value));
const previewDuration = 4.8;

function influence(x: number, y: number, centerX: number, centerY: number, radiusX: number, radiusY: number) {
  return Math.max(0, 1 - ((x - centerX) / radiusX) ** 2 - ((y - centerY) / radiusY) ** 2);
}

export async function mountLookout(
  host: HTMLElement,
  image: HTMLImageElement,
  destination: Language,
  signal: AbortSignal,
  onRenderFailure: () => void,
): Promise<LookoutScene | null> {
  await image.decode();
  if (signal.aborted) return null;
  const app = new Application();
  await app.init({
    preference: ["webgl"],
    autoStart: false,
    autoDensity: true,
    resolution: Math.min(devicePixelRatio, 1.5),
    backgroundAlpha: 0,
    width: 1,
    height: 1,
  });
  if (signal.aborted) {
    app.destroy({ removeView: true }, { children: true });
    return null;
  }

  const texture = Texture.from(image);
  const { width, height } = texture;
  const art = new MeshPlane({ texture, verticesX: 60, verticesY: 44 });
  const lights = new Graphics();
  const world = new Container();
  world.addChild(art, lights);
  app.stage.addChild(world);
  const buffer = art.geometry.getAttribute("aPosition").buffer;
  const positions = buffer.data as Float32Array;
  const rest = positions.slice();
  const courtyard = destination === "spanish";
  let elapsed = 0;
  let disposed = false;
  let failed = false;
  let observer: ResizeObserver | undefined;
  const canvas = app.canvas;

  function courtyardBreeze(fade: number) {
    const pulse = (delay: number) => Math.sin(Math.PI * clampUnit((elapsed - delay) / 3.8)) ** 2;
    const canopy = pulse(0);
    const cloth = pulse(.52);
    for (let i = 0; i < rest.length; i += 2) {
      const x = rest[i]!;
      const y = rest[i + 1]!;
      const u = x / width;
      const v = y / height;
      // Keep the hook and the adjacent doorframe out of the cloth's moving region.
      const fabric = influence(u, v, .873, .455, .022, .083) * clampUnit((v - .355) / .14);
      const leaves = influence(u, v, .66, .14, .30, .13);
      const shadows = influence(u, v, .20, .35, .16, .23);
      const puddle = influence(u, v, .65, .81, .28, .15);
      positions[i] = x + width * (
        leaves * canopy * .009 + shadows * canopy * .006 +
        fabric * cloth * .007 * Math.sin(v * 19 - elapsed * 3.6) +
        puddle * fade * .002 * Math.sin(v * 185 + elapsed * 2 + u * 5)
      );
    }
  }

  function riversideMotion(fade: number) {
    for (let i = 0; i < rest.length; i += 2) {
      const x = rest[i]!;
      const y = rest[i + 1]!;
      const u = x / width;
      const v = y / height;
      const water = influence(u, v, .35, .625, .32, .078);
      const reeds = influence(u, v, .128, .828, .115, .125);
      positions[i] = x + width * fade * (
        .0037 * water * Math.sin(v * 232 + elapsed * 2.4 + u * 16) +
        .004 * reeds * Math.sin(elapsed * 1.3 + u * 18)
      );
    }

    lights.clear();
    const progress = (elapsed - .45) / 4.2;
    if (progress < 0 || progress >= 1) return;
    const front = .09 + progress * .91;
    for (let car = 0; car < 4; car++) {
      const start = front - car * .070;
      const end = Math.min(.651, start + .063);
      const left = Math.max(.091, start);
      if (end <= left) continue;
      const rail = (u: number) => (.515 - .008 * u) * height;
      lights.poly([left * width, rail(left) - .013 * height, end * width, rail(end) - .013 * height,
        end * width, rail(end), left * width, rail(left)]).fill(0x333b4c);
      for (let window = 0; window < 6; window++) {
        const u = start + .007 + window * .008;
        if (u < left || u + .005 > end) continue;
        lights.rect(u * width, rail(u) - .011 * height, .005 * width, .005 * height).fill(0xffdda9);
        for (let line = 0; line < 4; line++) {
          const shimmer = .5 + .5 * Math.sin(elapsed * 4 + line * 2.4 + car);
          lights.rect((u + .003 * Math.sin(line + elapsed)) * width, (.573 + line * .015) * height,
            (.003 + shimmer * .009) * width, .0015 * height).fill({ color: 0xffca85, alpha: .10 + shimmer * .20 });
        }
      }
    }
  }

  function draw(delta: number) {
    elapsed = Math.min(elapsed + delta, previewDuration);
    const fade = clampUnit((previewDuration - elapsed) / .6);
    if (courtyard) courtyardBreeze(fade);
    else riversideMotion(fade);
    buffer.update();
    if (elapsed >= previewDuration) app.stop();
  }

  function resize() {
    const bounds = host.getBoundingClientRect();
    app.renderer.resize(Math.max(1, Math.round(bounds.width)), Math.max(1, Math.round(bounds.height)));
    const style = getComputedStyle(host);
    const focusX = Number.parseFloat(style.getPropertyValue("--lookout-focus-x"));
    const focusY = Number.parseFloat(style.getPropertyValue("--lookout-focus-y"));
    const scale = Math.max(bounds.width / width, bounds.height / height);
    world.scale.set(scale);
    world.position.set((bounds.width - width * scale) * focusX, (bounds.height - height * scale) * focusY);
    app.render();
  }

  function loseContext() {
    if (failed || disposed) return;
    failed = true;
    app.stop();
    onRenderFailure();
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    canvas.removeEventListener("webglcontextlost", loseContext);
    try {
      app.destroy({ removeView: true }, { children: true });
    } finally {
      texture.destroy(true);
    }
  }

  try {
    canvas.className = "lookout-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("webglcontextlost", loseContext);
    host.append(canvas);
    draw(0);
    resize();
    observer = new ResizeObserver(() => {
      if (disposed || failed) return;
      try { resize(); } catch { loseContext(); }
    });
    observer.observe(host);
    app.ticker.maxFPS = 30;
    app.ticker.add(ticker => draw(Math.min(.05, ticker.deltaMS / 1000)));
  } catch (error) {
    destroy();
    throw error;
  }

  return {
    setPlaying(playing) {
      if (disposed || failed) return;
      if (playing && elapsed < previewDuration) app.start();
      else app.stop();
    },
    destroy,
  };
}
