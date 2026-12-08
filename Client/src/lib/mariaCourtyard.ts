import * as THREE from "three";
import courtyardArt from "../assets/maria-courtyard.webp";

const wallDepth = 3.3;
const sill = .185;
const clothX = .595;

export function courtyardWind(seconds: number) {
  const cycle = Math.floor(seconds / 23);
  const age = seconds % 23 - 3 - 2 * Math.sin(cycle * 2.4);
  const pulse = (delay: number) => Math.sin(Math.PI * THREE.MathUtils.clamp((age - delay) / 3.8, 0, 1)) ** 2;
  return { gust: pulse(0), cloth: pulse(.48), drip: age - 4.6 };
}

export async function createCourtyard(leftFoot: THREE.Vector3, rightFoot: THREE.Vector3, light: THREE.DirectionalLight) {
  const painting = await new THREE.TextureLoader().loadAsync(courtyardArt);
  painting.colorSpace = THREE.SRGBColorSpace;
  const root = new THREE.Group();
  const time = { value: 0 };
  const gust = { value: 0 };
  const clothGust = { value: 0 };
  const drip = { value: -1 };
  const hem = { value: .62 };
  const bounds = { value: new THREE.Vector4() };
  const projection = new THREE.ShaderMaterial({
    uniforms: { painting: { value: painting }, bounds, time, gust, drip, hem,
      leftFoot: { value: leftFoot }, rightFoot: { value: rightFoot } },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D painting;
      uniform vec4 bounds;
      uniform float time, gust, drip, hem;
      uniform vec3 leftFoot, rightFoot;
      varying vec3 world;

      float leaf(vec2 p, vec2 center, vec2 axes) {
        vec2 delta = (p - center) / axes;
        return 1. - smoothstep(.45, 1.25, dot(delta, delta));
      }

      void main() {
        // Project the painted wall and tile through the same camera, across the floor seam.
        float ray = (-${wallDepth} - cameraPosition.z) / (world.z - cameraPosition.z);
        vec2 p = (mix(cameraPosition.xy, world.xy, ray) - bounds.xy) / bounds.zw + .5;
        float canopy = smoothstep(.73,.98,p.y)*(1.-smoothstep(.43,.59,p.x));
        vec2 uv = p;
        uv.x -= canopy * (.006*gust + .00075*sin(time*1.15+p.y*12.));
        vec3 color = texture2D(painting, uv).rgb;

        vec2 shade = p - vec2(.033,.021)*gust;
        shade.x += .23*(shade.y-.5);
        float shadow = 0.;
        for (int i=0; i<11; i++) {
          float leafIndex = float(i);
          vec2 center = vec2(.155+leafIndex*.034,.69+sin(leafIndex*.95)*.085-leafIndex*.013);
          shadow = max(shadow,.71*leaf(shade,center,vec2(.026,.045)));
          shadow = max(shadow,.62*leaf(shade,center+vec2(.034,-.094),vec2(.023,.054)));
        }
        color *= 1. - .26*shadow;

        float fall = clamp(drip/.47,0.,1.);
        float bead = leaf(p,vec2(${clothX},mix(hem,.145,fall*fall)),vec2(.0012,.009));
        color += bead*vec3(.32,.42,.39)*step(0.,drip)*(1.-step(.47,drip));
        float ringAge = drip-.47;
        float radius = length((p-vec2(${clothX},.145))*vec2(1.,4.));
        float ripple = 1.-smoothstep(.001,.004,abs(radius-.035*ringAge));
        color += vec3(.17,.14,.105)*ripple*step(0.,ringAge)*(1.-smoothstep(0.,.82,ringAge));

        if (world.y < .001) {
          float sole = max(leaf(world.xz,leftFoot.xz+vec2(0.,.035),vec2(.10,.17)),
                           leaf(world.xz,rightFoot.xz+vec2(0.,.035),vec2(.10,.17)));
          float castShadow = leaf(world.xz,vec2(.23,-.34),vec2(.42,.65));
          color *= 1. - .62*sole - .20*castShadow;
        }
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), projection);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), projection);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 5 - wallDepth;
  root.add(wall, floor);

  const clothGeometry = new THREE.PlaneGeometry(.31, .49, 20, 14);
  const clothMaterial = new THREE.MeshStandardMaterial({ color: 0x466f9b, roughness: .92, side: THREE.DoubleSide });
  clothMaterial.onBeforeCompile = shader => {
    shader.uniforms.time = time;
    shader.uniforms.clothGust = clothGust;
    shader.vertexShader = "uniform float time, clothGust; varying vec2 clothUV;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `
        #include <begin_vertex>
        clothUV = uv;
        float hang = 1. - uv.y;
        float flutter = sin(uv.x*16. + uv.y*6. - time*3.8);
        transformed += vec3(.06*hang*clothGust, .031*hang*hang*clothGust,
          .012*sin(uv.x*21.) + hang*(.016+.022*flutter+.095*clothGust));
      `);
    shader.fragmentShader = "varying vec2 clothUV;\n" + shader.fragmentShader.replace("#include <color_fragment>", `
      #include <color_fragment>
      float thread = sin(clothUV.x*850.)*sin(clothUV.y*1040.);
      float stripe = (1.-step(.055,clothUV.y))+step(.075,clothUV.y)*(1.-step(.093,clothUV.y));
      float pleat = cos(clothUV.x*21.);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.43,.51,.55),stripe*.72)*(1.+.065*thread+.13*pleat);
    `);
  };
  const cloth = new THREE.Mesh(clothGeometry, clothMaterial);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(.39,.018,.055), new THREE.MeshStandardMaterial({ color: 0x685545, roughness: .86 }));
  root.add(rail, cloth);
  const baseIntensity = light.intensity;

  return {
    root,
    resize(camera: THREE.PerspectiveCamera) {
      const portrait = 1 - THREE.MathUtils.smoothstep(camera.aspect, .42, 1.25);
      const height = Math.max(3.95 - .36 * portrait, (camera.position.z + wallDepth) * camera.aspect * .285);
      const width = height * (2 - .22 * portrait);
      const portraitShift = .049 * portrait;
      wall.scale.set(width, height, 1);
      wall.position.set(-width*portraitShift, height*(.5-sill), -wallDepth);
      bounds.value.set(wall.position.x, wall.position.y, width, height);
      const top = height*(.75-sill);
      rail.position.set(wall.position.x + width*(clothX-.5), top, -wallDepth+.055);
      cloth.position.set(rail.position.x, top-.245, -wallDepth+.078);
      hem.value = .75 - .49 / height;
    },
    update(seconds: number, reduced: boolean) {
      time.value = reduced ? 0 : seconds;
      const wind = courtyardWind(time.value);
      gust.value = wind.gust;
      clothGust.value = wind.cloth;
      drip.value = wind.drip;
      light.intensity = baseIntensity + .08*wind.gust;
    },
    dispose() {
      root.removeFromParent();
      wall.geometry.dispose();
      floor.geometry.dispose();
      projection.dispose();
      rail.geometry.dispose();
      rail.material.dispose();
      clothGeometry.dispose();
      clothMaterial.dispose();
      painting.dispose();
    },
  };
}
