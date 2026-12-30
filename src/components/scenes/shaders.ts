const NOISE = `
precision highp float;
uniform vec2 uSize;
float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
  return v;
}
`;

/** The globe fills the canvas except for a margin that holds its atmosphere. */
export const EARTH_FRAGMENT = `${NOISE}
uniform sampler2D uMap;
uniform float uAngle;
const float PI = 3.14159265;
void main() {
  vec2 p = (gl_FragCoord.xy / uSize * 2.0 - 1.0) * 1.35;
  float r = length(p);
  float px = 2.7 / uSize.x;
  vec3 light = normalize(vec3(-0.55, 0.5, 0.68));
  float side = clamp(dot(p / max(r, 0.001), light.xy) * 0.5 + 0.62, 0.0, 1.0);
  float halo = exp(-max(r - 1.0, 0.0) * 9.0) * smoothstep(1.35, 1.05, r) * 0.5 * side;
  vec3 color = vec3(0.36, 0.68, 0.98) * halo;
  float alpha = halo;
  float disc = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
  if (disc > 0.0) {
    vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
    // Lean the axis like the real planet, then spin around it.
    float c = cos(0.36), s = sin(0.36);
    vec3 q = vec3(c * n.x + s * n.y, -s * n.x + c * n.y, n.z);
    float lon = atan(q.x, q.z) - uAngle;
    float lat = asin(clamp(q.y, -1.0, 1.0));
    float land = smoothstep(0.35, 0.65, texture2D(uMap, vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI)).r);
    float cl = cos(lon), sl = sin(lon), cy = cos(lat);
    vec3 ground = vec3(sl * cy, q.y, cl * cy);
    vec3 sea = mix(vec3(0.10, 0.30, 0.62), vec3(0.22, 0.52, 0.82), fbm(ground * 2.6));
    vec3 soil = mix(vec3(0.38, 0.68, 0.60), vec3(0.72, 0.84, 0.66), smoothstep(0.35, 0.65, fbm(ground * 4.0 + 3.0)));
    float ice = smoothstep(0.86, 0.96, abs(q.y) + (fbm(ground * 6.0) - 0.5) * 0.12);
    vec3 surface = mix(mix(sea, soil, land), vec3(0.92, 0.96, 1.0), ice);
    // Clouds drift slightly ahead of the ground.
    float cloudLon = lon - uAngle * 0.18;
    vec3 air = vec3(sin(cloudLon) * cy, q.y * 2.1, cos(cloudLon) * cy);
    float cloud = smoothstep(0.52, 0.68, fbm(air * 2.7 + fbm(air * 3.0) * 0.9));
    surface = mix(surface, vec3(1.0), cloud * 0.82);
    float day = dot(n, light);
    float lit = smoothstep(-0.25, 0.75, day);
    vec3 shaded = surface * mix(vec3(0.07, 0.10, 0.22), vec3(1.06, 1.03, 0.98), lit);
    float glint = pow(max(dot(reflect(-light, n), vec3(0, 0, 1)), 0.0), 26.0) * (1.0 - land) * (1.0 - cloud);
    shaded += glint * 0.22;
    shaded += vec3(0.32, 0.62, 1.0) * pow(1.0 - n.z, 2.6) * (0.2 + 0.7 * lit);
    color = mix(color, shaded, disc);
    alpha = mix(alpha, 1.0, disc);
  }
  gl_FragColor = vec4(color, alpha);
}`;

/** A cratered lunar horizon lit by the same warm sun as the About page artwork. */
export const MOON_FRAGMENT = `${NOISE}
uniform vec3 uBall; // centre x, centre y, radius in pixels
float craters(vec3 p, float density) {
  vec3 cell = floor(p), f = fract(p);
  float h = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 o = vec3(float(x), float(y), float(z));
    vec3 id = cell + o;
    if (hash(id + 9.7) > density) continue;
    vec3 at = o + 0.5 + (vec3(hash(id), hash(id + 3.1), hash(id + 5.7)) - 0.5) * 0.6;
    float size = 0.22 + 0.32 * hash(id + 1.3);
    float d = length(f - at) / size;
    float bowl = (smoothstep(0.25, 0.95, d) - 1.0) * 0.8;
    float rim = exp(-pow((d - 1.0) * 5.0, 2.0)) * 0.42;
    h += (bowl + rim) * size * smoothstep(1.7, 1.1, d);
  }
  return h;
}
float height(vec3 n) {
  return craters(n * 5.0 + 2.3, 0.4) / 5.0
    + craters(n * 13.0 + 8.0, 0.2) / 13.0
    + craters(n * 34.0 + 1.0, 0.12) / 34.0
    + (fbm(n * 9.0) - 0.5) * 0.05
    + (fbm(n * 46.0) - 0.5) * 0.008;
}
void main() {
  vec2 p = (gl_FragCoord.xy - uBall.xy) / uBall.z;
  float r = length(p);
  // Uneven terrain breaks up the silhouette.
  float edge = 1.0 + (fbm(vec3(p / r * 11.0, 4.0)) - 0.5) * 0.022;
  p /= edge; r /= edge;
  float mask = 1.0 - smoothstep(1.0 - 1.2 / uBall.z, 1.0 + 1.2 / uBall.z, r);
  float glow = exp(-max(r - 1.0, 0.0) * 13.0) * 0.26;
  vec3 color = vec3(0.86, 0.55, 0.42) * glow;
  float alpha = glow;
  if (mask > 0.0) {
    vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
    float e = 0.0016;
    float h = height(n);
    vec3 grad = vec3(height(n + vec3(e,0,0)) - h, height(n + vec3(0,e,0)) - h, height(n + vec3(0,0,e)) - h) / e;
    grad -= n * dot(grad, n);
    vec3 bumped = normalize(n - grad * 0.85);
    vec3 light = normalize(vec3(-0.62, 0.62, 0.42));
    float lit = max(dot(bumped, light), 0.0);
    vec3 base = mix(vec3(0.70, 0.67, 0.66), vec3(0.86, 0.82, 0.77), fbm(n * 7.0 + 5.0));
    color = base * (vec3(0.15, 0.16, 0.27) + vec3(1.05, 0.95, 0.82) * lit);
    color += vec3(0.95, 0.72, 0.5) * pow(1.0 - n.z, 7.0) * 0.12;
    color = mix(vec3(0.86, 0.55, 0.42) * glow, color, mask);
    alpha = mix(glow, 1.0, mask);
  }
  gl_FragColor = vec4(color, alpha);
}`;
