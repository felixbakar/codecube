export const VERTEX = `
attribute vec3 aPosition, aNormal, aColor;
attribute float aMaterial;
uniform mat4 uCamera, uModel, uLight;
varying vec3 vWorld, vNormal, vColor;
varying float vMaterial;
varying vec4 vLight;
void main() {
  vec4 world = uModel * vec4(aPosition, 1.);
  vWorld = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
  vMaterial = aMaterial;
  vLight = uLight * world;
  gl_Position = uCamera * world;
}`;

const HEADER = `
precision highp float;
varying vec3 vWorld, vNormal, vColor;
varying float vMaterial;
varying vec4 vLight;
`;

/** Shadow pass: packs depth into a color, so no WebGL extension is needed. */
export const DEPTH = `${HEADER}
void main() {
  vec4 d = fract(gl_FragCoord.z * vec4(1., 255., 65025., 16581375.));
  d -= d.yzww * vec4(1./255., 1./255., 1./255., 0.);
  gl_FragColor = d;
}`;

export const SURFACES = `${HEADER}
uniform sampler2D uShadow;
uniform vec3 uEye, uFace, uBeacon;
uniform vec4 uCube;        // x, z and heading (cos, sin) of the cube
uniform float uAltitude;   // the shade and the arrow fade when the cube flies
uniform float uFloorAlpha; // below 1 lets the mirrored scene shine through
uniform float uFloorKind, uMirror;  // see FLOOR in stages/index.js
uniform vec3 uFloorDark, uFloorLight, uSun, uSky, uGround;
uniform vec4 uGhost;       // color of something that isn't built yet, w is 1 to turn it on
uniform vec4 uFog;         // color, and how far away it starts (0 is no fog)
uniform vec3 uHoles[12];   // x, z and depth of dug cells
uniform float uHoleCount;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 3.) * .27 + noise(p * 4.3 + 7.) * .15 + noise(p * 9.1) * .08; }

float sunlight(float bias) {
  vec3 p = vLight.xyz * .5 + .5;
  if (min(min(p.x, p.y), min(1. - p.x, 1. - p.y)) < .003) return 1.; // outside the shadow map
  float lit = 0.;
  for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) {
    float depth = dot(texture2D(uShadow, p.xy + vec2(i, j) * .0011), vec4(1., 1./255., 1./65025., 1./16581375.));
    lit += step(p.z - bias, depth);
  }
  return lit / 9.;
}

vec3 grass(vec2 p) {
  float c = cloud(p * .7), blades = noise(p * vec2(38., 55.));
  return mix(vec3(.24, .40, .15), vec3(.44, .58, .25), c) * (.82 + .3 * blades);
}

/** What a shiny surface reflects: a grey hall with rows of lamps in the ceiling. */
vec3 hall(vec3 r) {
  vec3 color = mix(vec3(.16, .16, .17), vec3(.55, .60, .66), smoothstep(-.3, .7, r.y));
  vec2 ceiling = r.xz / max(r.y, .08);
  float lamp = smoothstep(.34, .26, abs(fract(ceiling.x * .55 + .2) - .5)) * smoothstep(2.6, 2.2, abs(ceiling.y));
  return color + step(.05, r.y) * lamp * vec3(1.5, 1.5, 1.45);
}

void main() {
  if (uMirror > .5 && vWorld.y > .002) discard; // what is under the floor has no reflection
  if (vMaterial > 1.5 && vMaterial < 2.5) { gl_FragColor = vec4(vColor, 1.); return; }
  if (vMaterial > 6.5) { gl_FragColor = vec4(vMaterial > 7.5 ? uBeacon : uFace, 1.); return; }

  if (uGhost.w > .5) { // every other pixel, so what is behind shines through
    if (mod(floor(gl_FragCoord.x * .5) + floor(gl_FragCoord.y * .5), 2.) < 1.) discard;
    vec3 g = normalize(vNormal);
    gl_FragColor = vec4(uGhost.rgb * (.62 + .38 * abs(g.y) + .16 * g.x), 1.);
    return;
  }

  vec3 n = normalize(vNormal), v = normalize(uEye - vWorld), base = vColor;
  if (dot(n, v) < 0.) n = -n; // leaves and other thin things are lit on both sides
  float gloss = vMaterial, alpha = 1., ambient = 1., arrow = 0., isFloor = 0.;

  if (vMaterial > 2.5 && vMaterial < 3.5) {
    isFloor = 1.;
    vec2 p = vWorld.xz;
    for (int i = 0; i < 12; i++) {
      if (float(i) >= uHoleCount) break;
      vec2 d = abs(p - uHoles[i].xy);
      if (max(d.x, d.y) < .45) discard;
    }
    float c = cloud(p * 1.1);
    base = mix(uFloorDark, uFloorLight, c) * (.9 + .2 * cloud(p * 13.));
    vec2 cell = abs(fract(p + .5) - .5), edge = abs(p - vec2(2.5, 1.5)) - vec2(3., 2.);
    float outside = max(edge.x, edge.y), wear = smoothstep(.18, .5, cloud(p * 7.));
    float line = smoothstep(.026, .016, .5 - max(cell.x, cell.y));
    if (uFloorKind < .5) { // concrete: painted cell lines, hazard stripes around
      base *= 1. - .10 * smoothstep(.55, .8, noise(p * vec2(.6, 5.) + 9.));
      if (outside < .03) base = mix(base, vec3(.93, .93, .90), line * .9 * wear);
      else if (outside > .18 && outside < .34) base = mix(base, mix(vec3(.10), vec3(.95, .70, .08), step(.5, fract((p.x + p.y) * 2.6))), .85 * wear);
    } else if (uFloorKind < 1.5) { // dirt with chalk lines, grass around
      float ragged = outside + .16 * (noise(p * 6.) - .5);
      base *= .86 + .28 * noise(p * 23.);
      if (outside < .03) base = mix(base, vec3(.90, .87, .80), line * .55 * wear);
      base = mix(base, grass(p), smoothstep(.12, .24, ragged));
    } else if (uFloorKind < 2.5) { // asphalt with a stone curb, grass around
      base *= .9 + .2 * noise(p * 60.);
      if (outside < .03) base = mix(base, vec3(.88, .88, .84), line * .75 * wear);
      else if (outside < .22) base = vec3(.70, .69, .66) * (.86 + .14 * step(.04, fract((edge.x > edge.y ? p.y : p.x) * 1.5)));
      else base = grass(p);
    } else if (uFloorKind < 3.5) { // paving stones
      vec2 tile = abs(fract(p * 2.) - .5);
      base *= .84 + .3 * hash(floor(p * 2.));
      base *= 1. - .45 * smoothstep(.465, .49, max(tile.x, tile.y));
      if (outside < .03) base = mix(base, vec3(.95, .93, .86), line * .55);
    } else if (uFloorKind < 4.5) base = grass(p); // meadow
    else if (uFloorKind > 6.5) { // a mown part of the meadow, with chalk lines
      float mown = smoothstep(.05, -.02, outside + .05 * (noise(p * 9.) - .5));
      base = grass(p) * mix(.9, .97 + .07 * step(.5, fract((floor(p.x + .5) + floor(p.y + .5)) * .5 + .25)), mown);
      if (outside < .03) base = mix(base, vec3(.95, .96, .88), line * .42 * wear);
    }
    else if (uFloorKind > 5.5) { // cutting mat on a wooden table
      vec2 fine = abs(fract(p * 5. + .5) - .5);
      float small = smoothstep(.46, .49, max(fine.x, fine.y));
      if (outside < .3) base = mix(base * (1. + .16 * small), vec3(.80, .86, .72), max(line * step(outside, .03), smoothstep(.012, .004, abs(outside - .24))) * .6);
      else {
        float plank = floor(p.y * 1.4);
        base = mix(vec3(.50, .33, .19), vec3(.66, .46, .28), noise(vec2(p.x * 1.3 + plank * 7., p.y * 16.))) * (.88 + .2 * hash(vec2(plank, 3.)));
        base *= 1. - .5 * smoothstep(.03, .01, fract(p.y * 1.4));
        base *= mix(.72, 1., smoothstep(.3, .42, outside)); // the edge of the mat
      }
    } else { // polished stone tiles, one per cell
      base *= .9 + .2 * hash(floor(p + .5));
      base = mix(base, vec3(.78, .62, .30), smoothstep(.018, .010, abs(.47 - max(cell.x, cell.y))) * step(outside, .03) * .75);
      base *= 1. - .5 * line;
    }
    // Soft shade under the cube and the blue arrow it projects on the floor.
    vec2 q = p - uCube.xy;
    q = vec2(dot(q, uCube.zw), dot(q, vec2(-uCube.w, uCube.z)));
    vec2 blob = q * vec2(2.7, 3.6);
    float near = exp(-uAltitude * 2.);
    ambient = 1. - .55 * near * exp(-dot(blob, blob));
    arrow = smoothstep(.028, .012, abs(q.x + abs(q.y) * .9 - .66)) * step(abs(q.y), .15) * near;
    gloss = uFloorKind < .5 ? .42 + .2 * c : uFloorKind > 4.5 && uFloorKind < 5.5 ? .6 : .16;
    alpha = uFloorAlpha;
  }
  if (vMaterial > 3.5 && vMaterial < 4.5) {
    float row = vWorld.y * 11.9, across = (abs(n.x) > .5 ? vWorld.z : vWorld.x) * 5. + .5 * step(1., mod(row, 2.));
    vec2 brick = vec2(fract(across), fract(row));
    float joint = max(smoothstep(.06, .02, min(brick.x, 1. - brick.x) * .45), smoothstep(.10, .04, min(brick.y, 1. - brick.y)));
    if (abs(n.y) < .5) base = mix(base * (.80 + .4 * hash(vec2(floor(across), floor(row)))), vec3(.74, .71, .66), joint);
    gloss = .18;
  }
  if (vMaterial > 4.5 && vMaterial < 5.5) { base *= .80 + .20 * smoothstep(.0, .25, abs(fract(vWorld.x * 5.) - .5)); gloss = .3; }
  if (vMaterial > 5.5 && vMaterial < 6.5) { base *= .72 + .28 * smoothstep(.0, .16, fract(vWorld.y * 7.)); gloss = .35; }
  if (gloss < .15) base *= .90 + .2 * noise(vec2(vWorld.x + vWorld.z, vWorld.y) * vec2(9., 70.)); // paper fibres

  base = pow(base, vec3(2.2));
  vec3 sun = normalize(vec3(-.42, 1., .52)), halfway = normalize(sun + v);
  float facing = max(dot(n, sun), 0.);
  float lit = facing > 0. ? sunlight(.0022 + .004 * (1. - facing)) : 0.;
  float rim = pow(1. - max(dot(n, v), 0.), 5.);
  ambient *= mix(.62, 1., smoothstep(0., .35, vWorld.y + isFloor));

  vec3 color = base * (mix(uGround, uSky, n.y * .5 + .5) * ambient * .85 + uSun * facing * lit);
  color += hall(reflect(-v, n)) * (.03 + .5 * rim) * gloss * gloss * 1.6 * ambient;
  color += vec3(1.5) * lit * pow(max(dot(n, halfway), 0.), 20. + 200. * gloss) * gloss * gloss;
  color = mix(color, vec3(.02, .45, 1.5), arrow * .85);
  if (uFog.w > 0.) color = mix(color, pow(uFog.rgb, vec3(2.2)) * 1.6, 1. - exp(-max(length(uEye - vWorld) - uFog.w, 0.) * .09));
  color = color * (2.51 * color + .03) / (color * (2.43 * color + .59) + .14); // filmic tone curve
  gl_FragColor = vec4(pow(clamp(color, 0., 1.), vec3(1. / 2.2)), alpha);
}`;
