import { expect, spyOn, test } from "bun:test";
import { PerspectiveCamera, Texture, TextureLoader, Vector3 } from "three";
import type { Mesh, ShaderMaterial } from "three";
import { createRiverside } from "./akiraRiverside";

test("Akira's train crosses once, rests between crossings and disappears for reduced motion", async () => {
  const painting = new Texture();
  const load = spyOn(TextureLoader.prototype, "loadAsync").mockResolvedValue(painting);
  const dispose = spyOn(painting, "dispose");
  try {
    const room = await createRiverside(new Vector3(-.1, .08, 0), new Vector3(.1, .08, 0));
    try {
      const camera = new PerspectiveCamera(29, 390 / 844, .05, 20);
      camera.position.set(0, 1.45, 2.3);
      room.resize(camera);
      const plate = room.root.children[0] as Mesh;
      const { train, time } = (plate.material as ShaderMaterial).uniforms;
      room.update(12, false);
      expect(train!.value).toBeGreaterThan(0);
      expect(train!.value).toBeLessThan(1);
      room.update(13, true);
      expect(train!.value).toBeLessThan(-.154);
      expect(time!.value).toBe(0);
      room.update(29, false);
      expect(train!.value).toBeLessThan(-.154);
      expect(time!.value).toBe(29);
      expect(load).toHaveBeenCalledTimes(1);
    } finally {
      room.dispose();
    }
    expect(dispose).toHaveBeenCalledTimes(1);
  } finally {
    load.mockRestore();
  }
});
