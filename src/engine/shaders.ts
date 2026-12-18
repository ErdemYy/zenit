export const sphereVertex = /* glsl */ `
varying vec2 surfaceUv;
varying vec3 localNormal;
varying vec3 worldNormal;
varying vec3 worldPosition;
void main() {
  surfaceUv = uv;
  localNormal = normalize(normal);
  worldNormal = normalize(mat3(modelMatrix) * normal);
  worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(worldPosition, 1.0);
}`

export const earthFragment = /* glsl */ `
uniform sampler2D dayMap, nightMap, cloudMap, oceanMap, normalMap;
uniform vec3 sun;
uniform float cloudShift, exposure, glow, quality;
varying vec2 surfaceUv;
varying vec3 localNormal, worldNormal, worldPosition;

void main() {
  vec3 n = normalize(worldNormal);
  vec3 view = normalize(cameraPosition - worldPosition);
  float side = dot(n, sun);
  float facing = max(dot(n, view), 0.0);
  float day = smoothstep(-0.16, 0.23, side);
  float twilight = exp(-pow((side - 0.035) * 5.3, 2.0));
  vec2 uv = surfaceUv;
  float ocean = texture2D(oceanMap, uv).r;
  vec3 albedo = texture2D(dayMap, uv).rgb;
  float luminance = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
  albedo = mix(albedo, mix(vec3(luminance), albedo, 0.71) * vec3(0.69, 0.81, 0.87), ocean * 0.88);
  vec3 bump = texture2D(normalMap, uv).rgb * 2.0 - 1.0;
  vec3 tangent = normalize(cross(n, vec3(0.00001, 1.0, 0.0)));
  vec3 bitangent = normalize(cross(tangent, n));
  vec3 litNormal = normalize(n + (bump.x * tangent + bump.y * bitangent) * (1.0-ocean) * 0.19);
  float lambert = max(dot(litNormal, sun), 0.0);
  vec2 cloudUv = vec2(fract(uv.x + cloudShift), uv.y);
  float density = texture2D(cloudMap, cloudUv).r;
  float cloud = smoothstep(0.09, 0.88, density);
  float shadow = smoothstep(0.12, 0.82, texture2D(cloudMap, cloudUv + vec2(0.0027, -0.0023)).r) * 0.26;
  vec3 daylight = albedo * (0.20 * day + 1.35 * pow(lambert, 0.78)) * (1.0 - shadow * day);
  daylight += albedo * vec3(0.63, 0.22, 0.10) * twilight * 0.26;
  float spec = pow(max(dot(reflect(-sun, n), view), 0.0), 46.0);
  daylight += vec3(0.48, 0.68, 0.82) * spec * ocean * day * 0.25;
  vec3 ground = daylight + albedo * vec3(0.016, 0.026, 0.047) + vec3(0.0016, 0.0045, 0.012);
  vec3 night = texture2D(nightMap, uv).rgb;
  ground += pow(night, vec3(0.83)) * vec3(1.62, 1.02, 0.54) * (1.0 - smoothstep(-0.30, 0.06, side));
  float relief = (density - texture2D(cloudMap, cloudUv - vec2(0.0011, -0.0016)).r) * quality;
  vec3 clouds = vec3(0.67, 0.80, 0.92) * (0.16 * day + max(0.0, pow(lambert, 0.72) * 1.35 + relief * 0.73));
  clouds += vec3(0.42, 0.20, 0.10) * twilight * 0.46 + vec3(0.012, 0.020, 0.038);
  ground = mix(ground, clouds, cloud * 0.89);
  float haze = pow(1.0 - facing, 3.6) * (day * 0.47 + 0.07);
  ground += haze * vec3(0.079, 0.31, 0.62) * (0.76 + glow * 0.49);
  ground += pow(1.0 - facing, 2.8) * twilight * vec3(0.22, 0.095, 0.055) * (0.45 + glow);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor = vec4(max(ground + grain * 0.0032, 0.0) * exposure, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const atmosphereFragment = /* glsl */ `
uniform vec3 center, sun, magneticAxis;
uniform float glow, exposure, quality, clock, aurora, magneticAngle;
varying vec3 worldPosition;
float density(float height) {
  return exp(-max(height, 0.0) * 91.0) * (1.0 - smoothstep(0.036, 0.067, height));
}
void main() {
  vec3 ray = normalize(worldPosition - cameraPosition);
  vec3 eye = cameraPosition - center;
  float b = dot(eye, ray);
  float c = dot(eye, eye);
  float shell = 1.069;
  float halfChord = sqrt(max(0.0, b*b - c + shell*shell));
  float entry = -b-halfChord;
  float exitAt = -b+halfChord;
  float groundHit = b*b-c+1.0;
  if (groundHit > 0.0) exitAt = min(exitAt, -b-sqrt(groundHit));
  int steps = quality > 0.38 ? 12 : 7;
  float stepSize = (exitAt-entry)/float(steps);
  vec3 light = vec3(0.0);
  vec3 auroral = vec3(0.0);
  float g = dot(ray, sun);
  float forward = pow(max(-g, 0.0), 5.0);
  for (int i = 0; i < 12; i++) {
    if (i >= steps) break;
    vec3 sampleAt = eye + ray * (entry + (float(i)+0.5)*stepSize);
    float h = length(sampleAt)-1.0;
    vec3 n = normalize(sampleAt);
    float solar = dot(n, sun);
    float horizon = -sqrt(max(0.0, 1.0 - 1.0/pow(1.0+h, 2.0)));
    float lit = smoothstep(horizon - 0.08, horizon + 0.22, solar);
    float dawn = exp(-pow((solar - horizon - 0.055) * 10.5, 2.0));
    vec3 blue = vec3(0.056, 0.30, 0.95) * (0.027 + lit * (0.62 + 0.13*g*g));
    vec3 warm = vec3(0.96, 0.25, 0.071) * dawn * (0.12 + forward * 0.57);
    light += (blue + warm) * density(h) * stepSize;
    if (aurora > 0.008) {
      float longitude = atan(n.z, n.x) + magneticAngle;
      float latitude = abs(dot(n, magneticAxis));
      float oval = 0.887 + sin(longitude * 4.0 + clock * 0.16) * 0.019 + sin(longitude * 9.0 - clock * 0.13) * 0.012;
      float ribbon = exp(-pow((latitude - oval) * 62.0, 2.0));
      float curtain = 0.49 + 0.23 * sin(longitude * 67.0 + sin(longitude*19.0)*3.0 + clock*0.63);
      float arcs = smoothstep(0.05, 0.81, 0.53 + sin(longitude*3.5-clock*0.08)*0.47);
      float vertical = smoothstep(0.004, 0.028, h) * (1.0-smoothstep(0.038, 0.066, h));
      vec3 green = mix(vec3(0.019, 0.74, 0.39), vec3(0.31, 0.21, 0.67), smoothstep(0.034, 0.070, h));
      auroral += green * ribbon * curtain * arcs * vertical * (1.0-smoothstep(-0.4, 0.12, solar)) * stepSize;
    }
  }
  vec3 rgb = (light * (1.82 + glow * 2.95) + auroral * aurora * 20.0) * exposure;
  gl_FragColor = vec4(rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.a = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
}`

export const starVertex = /* glsl */ `
attribute float size;
attribute float seed;
varying vec3 tint;
varying float pulse;
uniform float clock;
uniform float pixelRatio;
void main() {
  tint = color;
  pulse = 0.87 + sin(seed * 64.0 + clock * (0.20 + seed * 0.45)) * 0.13;
  gl_PointSize = size * pixelRatio;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
export const starFragment = /* glsl */ `
varying vec3 tint;
varying float pulse;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float core = exp(-d*d*24.0) * (1.0-smoothstep(0.28,0.5,d));
  gl_FragColor = vec4(tint, core * pulse);
}`
