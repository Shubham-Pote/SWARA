import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import riverArt from "../assets/akira-river.webp";

// The bridge deck, tree silhouettes and waterline are registered to the painted plate.
const riverFragment = `
  uniform sampler2D painting;
  uniform float time, train;
  varying vec2 p;
  float band(float x, float a, float b, float edge) {
    return smoothstep(a-edge,a,x)*(1.-smoothstep(b,b+edge,x));
  }
  void main(){
    float water = 1.-smoothstep(.302,.318,p.y);
    float swell = sin(p.y*350.+time*1.2+sin(p.x*20.))+sin(p.y*790.-time*.85);
    vec2 uv = p + water*vec2(.00085*swell,.0005*sin(p.x*36.+time*.7));
    uv.x += band(p.y,.58,.93,.06)*.00065*sin(time*.14+p.y*22.);
    vec3 color = texture2D(painting,uv).rgb;
    float x = p.x-train;
    float consist = band(x,0.,.154,.0004)*band(p.x,.111,.865,.003);
    float car = fract(x/.0385);
    float body = consist*band(car,.017,.983,.014)*band(p.y,.484,.507,.001);
    float windows = band(fract(car*7.),.15,.80,.07)*band(car,.06,.95,.025);
    color = mix(color,vec3(.145,.196,.245),body);
    color = mix(color,vec3(.94,.65,.33),body*windows*band(p.y,.493,.502,.001));
    color += consist*water*windows*vec3(.32,.13,.035)
       *band(p.y,.10,.284,.025)*smoothstep(1.05,1.85,swell);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`;

export async function createRiverside(leftFoot: THREE.Vector3, rightFoot: THREE.Vector3) {
  const painting = await new THREE.TextureLoader().loadAsync(riverArt);
  painting.colorSpace = THREE.SRGBColorSpace;
  const root = new THREE.Group();
  const time = { value: 0 }, train = { value: -.2 };
  const distance = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { painting: { value: painting }, time, train },
    vertexShader: "varying vec2 p; void main(){ p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: riverFragment,
  }));
  root.add(distance);
  const pavilion = new THREE.Group();
  root.add(pavilion);
  // Akira's body mesh has its sole vertices at model-space Y = 0.
  const floorY = 0;
  pavilion.position.y = floorY;
  const pieces: THREE.BufferGeometry[] = [];
  function timber(x: number, y: number, z: number, w: number, h: number, d: number, color: number, angle = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    const tint = new THREE.Color(color);
    const colors = [];
    for (let i = 0; i < 24; i++) colors.push(tint.r, tint.g, tint.b);
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    pieces.push(g.rotateZ(angle).translate(x, y, z));
  }
  // Batch the roof, post, bench and paperback into one draw.
  timber(-1.12, 2.34, -1.25, 2.36, .09, 2.4, 0x34494d, -.045);
  timber(-1.12, 2.27, -.09, 2.4, .095, .055, 0x916e59, -.045);
  timber(0, 1.15, -1.5, .10, 2.3, .13, 0x507071);
  timber(0, .09, -1.5, .145, .18, .17, 0x344853);
  timber(-.18, 2.08, -1.5, .075, .54, .095, 0x567372, .73);
  timber(0, 1.63, -1.431, .074, .17, .009, 0x40575a);
  for (const y of [1.57, 1.69]) timber(0, y, -1.425, .016, .015, .008, 0xb3b7a9);
  for (let i = 0; i < 4; i++) timber(-.54, .48, -1.38 + i * .105, 1.68, .054, .096, i % 2 ? 0x9e795e : 0xad876a);
  for (const x of [-1.2, .12]) timber(x, .235, -1.21, .08, .45, .31, 0x465d60);
  timber(.18, .519, -1.13, .195, .022, .14, 0xeee1ba);
  timber(.18, .533, -1.13, .201, .006, .145, 0x496e72);
  timber(.095, .537, -1.13, .016, .002, .145, 0x819189);
  timber(.194, .537, -1.14, .058, .002, .008, 0xdacdaa);
  const structure = mergeGeometries(pieces)!;
  pieces.forEach(g => g.dispose());
  const weathered = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  weathered.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec3 localPoint;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>", "#include <begin_vertex>\n localPoint = position;");
    shader.fragmentShader = "varying vec3 localPoint;\n" + shader.fragmentShader.replace(
      "#include <color_fragment>", `#include <color_fragment>
        float grain = sin(localPoint.z*420.+2.*sin(localPoint.x*7.)) * sin(localPoint.z*71.);
        float patina = sin(localPoint.y*18.+sin(localPoint.x*125.))*sin(localPoint.z*57.);
        diffuseColor.rgb *= 1.+.10*(vColor.r>vColor.b ? grain : patina);
      `);
  };
  pavilion.add(new THREE.Mesh(structure, weathered));
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(.032, .085, 1, 5), new THREE.MeshStandardMaterial({ color: 0xefbc90, side: THREE.DoubleSide }));
  paper.geometry.translate(0, -.0425, 0);
  paper.position.set(.21, .523, -1.06);
  pavilion.add(paper);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 7), new THREE.ShaderMaterial({
    vertexShader: "varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 p;void main(){
      vec2 seam=abs(fract(p/vec2(1.6,1.13)+.5)-.5)/max(fwidth(p),vec2(.0001));
      float grain=fract(sin(dot(floor(p*260.),vec2(12.99,78.23)))*4375.5);
      float shade=smoothstep(-1.8,.7,p.x+.12*p.y);
      vec3 c=mix(vec3(.057,.081,.102),vec3(.154,.177,.205),shade);
      float damp=smoothstep(.46,.8,sin(p.y*4.+.7*sin(p.x*3.))*.5+.35*sin(p.x*2.+p.y));
      c+=grain*.02+.009*sin(3.*p.x+sin(5.*p.y))+damp*vec3(.033,.028,.041);
      gl_FragColor=vec4(c*mix(.61,1.,smoothstep(0.,1.2,min(seam.x,seam.y))),1.);
      #include <colorspace_fragment>
    }`,
  }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, floorY, -.7);
  root.add(ground);
  for (const foot of [leftFoot, rightFoot]) {
    const sole = new THREE.Mesh(new THREE.PlaneGeometry(.21, .35), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 p;void main(){gl_FragColor=vec4(.07,.09,.11,.59*(1.-smoothstep(.14,1.,length(p))));}",
    }));
    sole.position.set(foot.x, floorY + .002, foot.z + .035);
    sole.rotation.x = -Math.PI / 2;
    root.add(sole);
  }
  const reeds = new THREE.BufferGeometry();
  const blades: number[] = [];
  for (let i = 0; i < 190; i++) {
    const clump = Math.floor(i / 10);
    const x = -5 + clump * .55 + .18 * Math.sin(i * 78.3), z = -4.28 - .1 * Math.cos(i * 24.);
    const height = .08 + .21 * (.5 + .5 * Math.sin(i * 61.6));
    const tip = x + .035 + .1 * Math.cos(i * 17.3);
    blades.push(x, -.06, z, x + .013, -.06, z, tip, height, z);
  }
  reeds.setAttribute("position", new THREE.Float32BufferAttribute(blades, 3));
  root.add(new THREE.Mesh(reeds, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { time },
    vertexShader: `uniform float time;void main(){vec3 p=position;
      p.x+=max(p.y,0.)*(.17*sin(time*1.4+p.x)+.12*sin(.43*time+p.x));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: "void main(){gl_FragColor=vec4(.22,.31,.31,1.);}",
  })));
  let nextTrain = 6, crossing = 0;
  return {
    root,
    resize(camera: THREE.PerspectiveCamera) {
      const depth = 12, height = 2 * (camera.position.z + depth) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const width = Math.max(height * 2, height * camera.aspect) * 1.03;
      distance.scale.set(width, width / 2, 1);
      const portraitShift = .16 * Math.max(0, 1 - camera.aspect);
      distance.position.set(width * portraitShift, camera.position.y + .055, -depth);
      pavilion.position.x = -Math.min(1.45, .78 * camera.aspect);
    },
    update(t: number, reduced: boolean) {
      time.value = reduced ? 0 : t;
      if (t >= nextTrain) {
        crossing = nextTrain;
        nextTrain += 49 + Math.random() * 32;
      }
      const passing = !reduced && crossing > 0 && t - crossing < 17;
      train.value = passing ? -.06 + (t - crossing) * .061 : -.2;
      paper.rotation.x = -.9 + .16 * Math.sin(time.value * 1.4 - .9) + .08 * Math.sin(time.value * .43 - .4);
    },
    dispose() {
      root.removeFromParent();
      root.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      painting.dispose();
    },
  };
}
