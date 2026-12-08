declare const SWARA_STATIC_BUILD: true;

// shortcut: Use Pixi's CommonJS entry until Bun's HTML server bundles its ESM extension imports correctly.
const { Application, Container, Graphics, Sprite, Texture } = typeof SWARA_STATIC_BUILD !== "undefined"
  ? await import("pixi.js")
  : require("pixi.js") as typeof import("pixi.js");

type Artwork = {
  rooftop: string;
  paper: string;
  foliage: string;
  lanterns: ReadonlyArray<{ x: number; y: number; width: number; maxWidth: number }>;
};

export type TerraceScene = {
  setProgress: (days: number) => void;
  setPlaying: (playing: boolean) => void;
  destroy: () => void;
};

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function softLight() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(.42, "#ffffff8e");
  gradient.addColorStop(1, "#ffffff00");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 96, 96);
  return Texture.from(canvas);
}

function flameCel(tip: number, height: number) {
  return new Graphics().moveTo(0, 7)
    .bezierCurveTo(-7, 7, -7, 1, tip, -height)
    .bezierCurveTo(tip + 1, -3, 8, 3, 4, 6)
    .bezierCurveTo(3, 7, 2, 7, 0, 7)
    .fill(0xffe6a3);
}

export async function mountTerrace(host: HTMLElement, art: Artwork, progress: number, signal: AbortSignal,
  onRenderFailure: () => void): Promise<TerraceScene | null> {
  const [roofImage, paperImage, foliageImage] = await Promise.all([
    loadImage(art.rooftop), loadImage(art.paper), loadImage(art.foliage),
  ]);
  if (signal.aborted) return null;

  const app = new Application();
  await app.init({
    preference: ["webgl"],
    autoStart: false,
    autoDensity: true,
    resolution: Math.min(devicePixelRatio, 1.5),
    backgroundColor: 0x10192d,
    width: 1,
    height: 1,
  });
  if (signal.aborted) {
    app.destroy({ removeView: true }, { children: true });
    return null;
  }

  const roofTexture = Texture.from(roofImage);
  const paperTexture = Texture.from(paperImage);
  const foliageTexture = Texture.from(foliageImage);
  const lightTexture = softLight();
  const background = new Sprite(roofTexture);
  background.anchor.set(.6, .5);
  const mist = new Sprite(lightTexture);
  mist.anchor.set(.5);
  mist.tint = 0x9ab1ec;
  mist.alpha = .15;
  const highCloud = new Sprite(lightTexture);
  highCloud.anchor.set(.5);
  highCloud.tint = 0xed9fca;
  const horizon = new Sprite(lightTexture);
  horizon.anchor.set(.5);
  horizon.tint = 0xf39b88;
  horizon.alpha = .18;
  const meteor = new Container();
  const meteorGlow = new Sprite(lightTexture);
  meteorGlow.anchor.set(.5);
  meteorGlow.tint = 0x9dbdff;
  meteorGlow.width = meteorGlow.height = 18;
  meteor.addChild(meteorGlow, new Graphics()
    .poly([0, 0, -15, -2.3, -86, 1.2, -28, 1.6]).fill({ color: 0x8eaaff, alpha: .52 })
    .poly([0, 0, -10, -.7, -63, 0, -13, .65]).fill({ color: 0xe2eaff, alpha: .83 })
    .poly([-3, .2, -15, 1.3, -61, 4, -21, .2]).fill({ color: 0xf0a3d1, alpha: .55 })
    .circle(0, 0, 1.5).fill(0xffefd9));
  const stars = new Container();
  for (let i = 0; i < 28; i++) {
    const star = new Sprite(lightTexture);
    star.anchor.set(.5);
    star.tint = i % 5 === 0 ? 0xf5d6f4 : 0xbaceff;
    star.width = star.height = i % 6 === 0 ? 3.8 : 2.2;
    stars.addChild(star);
  }
  const foliage = new Sprite(foliageTexture);
  foliage.anchor.set(.88, .91);
  const lightSpill = new Container();
  const lanternLayer = new Container();
  app.stage.addChild(background, horizon, stars, highCloud, meteor, mist, lightSpill, lanternLayer, foliage);

  const lamps = art.lanterns.map((position, i) => {
    const body = new Container();
    const paper = new Sprite(paperTexture);
    paper.anchor.set(.5);
    const halo = new Sprite(lightTexture);
    halo.anchor.set(.5);
    halo.tint = 0xffaa50;
    const spill = new Sprite(lightTexture);
    spill.anchor.set(.5);
    spill.tint = 0xf7b269;
    spill.blendMode = "add";
    const flames = [flameCel(-2, 8), flameCel(1, 10), flameCel(3, 7), flameCel(0, 9)];
    lightSpill.addChild(spill);
    lanternLayer.addChildAt(body, 0);
    body.addChild(halo, paper, ...flames);
    const lit = progress > i;
    return { position, body, paper, halo, spill, flames, lit, energy: Number(lit), flare: 0 };
  });

  let elapsed = 0;
  let width = 1;
  let height = 1;
  const swayPeriods = [13, 17, 23];

  function draw(delta: number) {
    elapsed += delta;
    const gust = Math.sin(elapsed * .78) + .34 * Math.sin(elapsed * 1.57);
    background.position.set(width * .6 + Math.sin(elapsed * .22) * width * .013, height * .5);
    mist.position.set(width * (.68 + Math.sin(elapsed * .27) * .21), height * (.25 + Math.sin(elapsed * .13) * .04));
    highCloud.position.set(width * (.66 + Math.sin(elapsed * .16 + 1.4) * .19), height * .13);
    highCloud.alpha = .17 + Math.sin(elapsed * .24) * .045;
    horizon.position.set(width * .79, height * .69);
    stars.children.forEach((star, index) => {
      star.alpha = .29 + .23 * Math.sin(elapsed * (.65 + (index % 4) * .22) + index * 2.17);
    });

    // Let the sky settle before the first pass and leave a long gap between passes.
    const passage = ((elapsed + 26) % 30) / 2.65;
    meteor.visible = passage < 1;
    if (meteor.visible) {
      meteor.position.set(width * (.53 + .38 * passage), height * (.055 + .11 * passage));
      meteor.alpha = .88 * Math.sin(Math.PI * passage);
    }
    foliage.rotation = gust * .035;

    const drift = ((elapsed + 22) % 27) / 9;
    const closePass = drift < 1 ? Math.sin(Math.PI * drift) ** 2 : 0;
    lamps.forEach((lamp, i) => {
      const phase = elapsed * Math.PI * 2 / (swayPeriods[i] ?? 17) + i * 1.23;
      const near = i === 0 ? closePass : 0;
      const distance = 1 - i * .23;
      const frame = Math.floor(elapsed * 9 + i * 2) % lamp.flames.length;
      lamp.energy += (Number(lamp.lit) - lamp.energy) * (1 - Math.exp(-delta * 6));
      lamp.flare *= Math.exp(-delta * 2.7);
      const flicker = .88 + Math.sin(elapsed * 9.1 + i) * .065 + Math.sin(elapsed * 14.6 - i * 3) * .045;
      const glow = lamp.energy * flicker + lamp.flare * lamp.energy * .45;
      lamp.body.position.set(
        width * (lamp.position.x + .029 * distance * Math.sin(phase + .65) + gust * .009 * distance + .042 * near),
        height * (lamp.position.y - .085 * distance * Math.sin(phase) - .17 * near),
      );
      lamp.body.rotation = Math.sin(phase + .8) * .13 + gust * .026;
      const zoom = 1 + near * .39 + Math.sin(phase + .3) * .048;
      lamp.body.scale.set(zoom * (1 - .10 * (1 + Math.sin(phase * 2))), zoom);
      lamp.body.alpha = .92 + .06 * distance;
      lamp.halo.alpha = Math.min(.86, glow * (.48 + distance * .16 + near * .29));
      lamp.spill.alpha = Math.min(.5, glow * distance * (.16 + near * .38));
      lamp.spill.position.set(lamp.body.x, lamp.body.y + height * (.15 + .05 * distance));
      const shade = Math.round(89 + Math.min(1, glow) * (126 + distance * 38));
      lamp.paper.tint = (shade << 16) | (shade << 8) | Math.min(255, shade + 17);
      lamp.flames.forEach((cel, index) => {
        cel.visible = index === frame && lamp.energy > .02;
        cel.alpha = Math.min(.58, glow * .53);
      });
    });
  }

  function resize() {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    app.renderer.resize(width, height);
    background.scale.set(1.07 * Math.max(width / roofImage.width, height / roofImage.height));
    mist.width = width * .65;
    mist.height = height * .32;
    highCloud.width = width * .53;
    highCloud.height = height * .17;
    horizon.width = width * .9;
    horizon.height = height * .45;
    meteor.rotation = Math.atan2(height * .11, width * .38);
    meteor.scale.set(Math.min(1, width / 470));
    foliage.width = Math.min(width * .29, 165);
    foliage.scale.y = foliage.scale.x;
    foliage.position.set(width * 1.018, height * 1.04);
    stars.children.forEach((star, index) => {
      star.position.set(width * (.09 + ((index * 41) % 101) / 112), height * (.04 + ((index * 29) % 97) / 188));
    });

    const paperAspect = paperImage.width / paperImage.height;
    lamps.forEach(lamp => {
      const size = Math.min(width * lamp.position.width, lamp.position.maxWidth, height * .39 * paperAspect);
      const paperHeight = size / paperAspect;
      lamp.paper.width = size;
      lamp.paper.height = paperHeight;
      lamp.halo.width = size * 2.75;
      lamp.halo.height = paperHeight * 2.45;
      lamp.halo.y = paperHeight * .12;
      lamp.spill.width = size * 3.45;
      lamp.spill.height = height * .54;
      lamp.flames.forEach(cel => {
        cel.y = paperHeight * .295;
        cel.scale.set(size * .0125);
      });
    });
    draw(0);
    app.render();
  }

  const canvas = app.canvas;
  let observer: ResizeObserver | undefined;
  let lost = false;
  let disposed = false;
  const handleFailure = () => {
    lost = true;
    app.stop();
    onRenderFailure();
  };

  function destroy() {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    canvas.removeEventListener("webglcontextlost", handleFailure);
    try {
      app.destroy({ removeView: true }, { children: true });
    } finally {
      [roofTexture, paperTexture, foliageTexture, lightTexture].forEach(texture => texture.destroy(true));
    }
  }

  try {
    resize();
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("webglcontextlost", handleFailure);
    observer = new ResizeObserver(() => {
      if (lost || disposed) return;
      try { resize(); } catch {
        handleFailure();
        destroy();
      }
    });
    observer.observe(host);
    app.ticker.maxFPS = 30;
    app.ticker.add(ticker => draw(Math.min(.05, ticker.deltaMS / 1000)));
    host.append(canvas);
  } catch (error) {
    destroy();
    throw error;
  }

  return {
    setProgress(days) {
      lamps.forEach((lamp, i) => {
        const lit = days > i;
        if (lit && !lamp.lit) lamp.flare = 1;
        lamp.lit = lit;
      });
    },
    setPlaying(playing) {
      if (disposed) return;
      if (playing && !lost) app.start();
      else app.stop();
    },
    destroy,
  };
}
