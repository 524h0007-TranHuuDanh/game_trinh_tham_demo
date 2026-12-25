/** Chương trình GLSL. */
const COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler2DArray;
precision highp sampler2DShadow;
`;

export const paperVertex = COMMON + `
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv;
layout(location=3) in float aPage;
layout(location=4) in float aSlot;
uniform mat4 uView, uModel;
uniform sampler2D uFade;
out vec3 vPos, vNormal;
out vec3 vUv;
flat out float vFade;
void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vPos = world.xyz;
  vNormal = mat3(uModel) * aNormal;
  vUv = vec3(aUv, aPage);
  int slot = int(aSlot + 0.5);
  vFade = texelFetch(uFade, ivec2(slot & 255, slot >> 8), 0).r;
  gl_Position = uView * world;
}`;

const LIGHTING = `
uniform vec3 uEye, uAmbient, uKey, uLight, uFog, uFocus;
uniform float uCel; /* số nấc sáng tối của cảnh vẽ tay, 0 là chuyển mượt như 3D */
uniform float uDensity, uTime, uFill; /* uFill: phần nguồn sáng chính hắt vào chỗ khuất */
uniform mat4 uShadowView;
uniform sampler2DShadow uShadow;
uniform int uLightCount;
uniform vec4 uLightPos[24];
uniform vec3 uLightColor[24];
uniform vec2 uScreen;
uniform float uVignette;
uniform float uCinematic;

float shadowAt(vec3 p, vec3 n) {
  vec4 s = uShadowView * vec4(p + n * 0.04, 1.0);
  vec3 c = s.xyz * 0.5 + 0.5;
  if (any(lessThan(c, vec3(0.0))) || any(greaterThan(c, vec3(1.0)))) return 1.0;
  float sum = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
    sum += texture(uShadow, vec3(c.xy + vec2(x, y) * 1.4 / 2048.0, c.z - 0.0006));
  return sum / 9.0;
}

vec3 lightAt(vec3 p, vec3 n) {
  float facing = max(dot(n, -uLight), 0.0);
  vec3 sum = uAmbient * (0.82 + 0.18 * n.z) + uKey * (uFill + 0.75 * facing * shadowAt(p, n));
  for (int i = 0; i < uLightCount; i++) {
    vec3 d = uLightPos[i].xyz - p;
    float q = dot(d, d) / (uLightPos[i].w * uLightPos[i].w);
    if (q >= 1.0) continue;
    float fall = (1.0 - q) * (1.0 - q);
    sum += uLightColor[i] * fall * (0.4 + 0.6 * max(dot(n, normalize(d)), 0.0));
  }
  sum /= 1.0 + 0.28 * max(sum.r, max(sum.g, sum.b));
  if (uCel < 0.5) return sum;
  // tô theo mảng: mỗi nấc một màu phẳng, mép nấc chỉ hơi mềm như màu loang
  float level = max(max(sum.r, max(sum.g, sum.b)), 0.001), k = sqrt(level) * uCel, flat_ = floor(k) + smoothstep(0.38, 0.62, fract(k));
  flat_ = max(flat_, 0.7) / uCel;
  return sum / level * flat_ * flat_;
}

vec3 finish(vec3 color, vec3 p, float glow) {
  float distance = max(0.0, length(p - uEye) - 9.0);
  color = mix(color, uFog, (1.0 - exp(-distance * uDensity)) * (1.0 - glow * 0.65));
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  vec3 split = mix(vec3(0.94, 0.98, 1.045), vec3(1.075, 1.0, 0.905), smoothstep(0.08, 0.82, luma));
  vec3 film = (color * split - 0.5) * 1.045 + 0.5;
  float filmLuma = dot(film, vec3(0.2126, 0.7152, 0.0722));
  film = mix(vec3(filmLuma), film, 1.06);
  color = mix(color, film, uCinematic);
  vec2 c = gl_FragCoord.xy / uScreen - 0.5;
  return color * (1.0 - dot(c, c) * uVignette);
}`;

/* Sương mù: lưới ô trên mặt sàn (xem fog.js); mép ô được làm lượn theo chỗ trong phòng cho khỏi vuông như bàn cờ. */
const VEIL = `
uniform sampler2D uSeen;
uniform vec4 uSeenAt; /* góc và bề rộng, bề sâu của lưới (mét); rộng 0 là không che */
uniform vec3 uHide;
float seenAt(vec3 p) {
  if (uSeenAt.z <= 0.0) return 1.0;
  vec2 sway = vec2(sin(p.y * 8.3 + p.z * 6.1) + sin(p.y * 19.0), sin(p.x * 9.7 + p.z * 5.3) + sin(p.x * 17.0)) * 0.035;
  return smoothstep(0.3, 0.7, texture(uSeen, (p.xy + sway - uSeenAt.xy) / uSeenAt.zw).r);
}`;

/* Diễn viên: một tấm giấy đứng hướng về máy quay, kéo gần lại uPull mét để không cắm vào giấy sau lưng. */
export const actorVertex = COMMON + `
uniform mat4 uView;
uniform vec3 uFeet, uRight, uUp, uEyeAt;
uniform vec4 uBox;
uniform float uPull, uLean; /* uLean: máy chúc xuống thì phần cao của người gần máy hơn bàn chân */
out vec3 vPos;
out vec3 vSpot; /* toạ độ tranh nhân w, để tấm tranh không méo khi trên dưới khác độ sâu */
void main() {
  vec2 uv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = uBox.xy + uv * uBox.zw;
  vPos = uFeet + uRight * p.x + uUp * p.y;
  gl_Position = uView * vec4(uEyeAt + (vPos - uEyeAt) * (1.0 - (uPull + max(p.y, 0.0) * uLean) / distance(uFeet, uEyeAt)), 1.0);
  vSpot = vec3(uv, 1.0) * gl_Position.w;
}`;

export const actorFragment = COMMON + LIGHTING + `
uniform sampler2D uActor, uNormals;
uniform vec3 uFacing, uAcross, uAbove; /* ba trục của tấm tranh trong thế giới */
uniform float uSoft; /* bán kính nhoè (điểm ảnh màn hình): người đứng ngoài tầm nét */
uniform float uForm; /* 0: cả người nhận sáng như một tờ giấy, 1: theo khối thật */
uniform float uGhost; /* bóng mờ: nhạt và sáng lên như sương, không chỉ trong suốt */
uniform float uShown; /* người đứng trong chỗ sương che thì chìm theo */
uniform float uPencil;
uniform float uShare;
uniform vec3 uTint; /* màu phủ lên người cho chìm vào tông cảnh */
in vec3 vPos;
in vec3 vSpot;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
vec4 softly(vec2 at) {
  if (uSoft < 0.5) return texture(uActor, at);
  vec2 x = dFdx(at) * uSoft, y = dFdy(at) * uSoft;
  float level = log2(max(1.0, length(x * vec2(textureSize(uActor, 0))) * 0.3));
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 20; i++) {
    float r = sqrt((float(i) + 0.5) / 20.0), a = float(i) * 2.39996;
    vec2 q = at + x * cos(a) * r + y * sin(a) * r;
    sum += textureLod(uActor, q, level) * step(0.0, min(q.x, q.y)) * step(max(q.x, q.y), 1.0);
  }
  return sum / 20.0;
}

void main() {
  vec4 c = softly(vSpot.xy / vSpot.z);
  outSurface = vec4(uFacing * 0.5 + 0.5, 0.75) * (uSoft < 0.5 ? 1.0 : c.a); // người nhoè: viền càng trong thì càng tính là hậu cảnh
  if (uPencil > 0.5) {
    // Tranh chì lấy sắc độ của chính nhân vật, chỉ nhận một phần ánh sáng cảnh; viền cắt gọn để vẽ nét.
    if (c.a < 0.5) discard;
    vec3 tone = c.rgb / c.a;
    outColor = vec4(tone * mix(vec3(1.0), lightAt(vPos - uLight * 0.9, uFacing) * 1.6, 0.2), 1.0);
    return;
  }
  if (c.a < 0.04) discard;
  vec3 r = texture(uNormals, vSpot.xy / vSpot.z).xyz * 2.0 - 1.0;
  vec3 form = dot(r, r) > 0.2 && dot(r, r) < 2.0 ? normalize(uAcross * r.x + uAbove * r.y + uFacing * r.z) : uFacing;
  // Lấy sáng ở điểm nhích về phía nguồn sáng để không tự đổ bóng lên mình.
  vec3 light = lightAt(vPos - uLight * 0.9, normalize(mix(uFacing, form, uForm)));
  vec3 lit = c.rgb / c.a * mix(vec3(1.0), light * 1.45, uShare);
  lit *= uTint;
  vec3 ink = finish(lit, vPos, 0.0);
  ink = mix(ink, vec3(0.86, 0.9, 0.96), uGhost * (0.75 - 0.45 * dot(ink, vec3(0.3, 0.59, 0.11))));
  outColor = vec4(ink * c.a, c.a) * uShown;
  outSurface *= uShown;
}`;

export const actorShadowFragment = COMMON + `
uniform sampler2D uActor;
in vec3 vSpot;
void main() { if (texture(uActor, vSpot.xy / vSpot.z).a < 0.5) discard; }`;

/* Vệt bóng mờ dưới chân. */
export const contactVertex = COMMON + `
uniform mat4 uView;
uniform vec3 uFeet;
out vec2 vAt;
void main() {
  vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  gl_Position = uView * vec4(uFeet + vec3(vAt * 0.42, 0.008), 1.0);
}`;

export const contactFragment = COMMON + `
in vec2 vAt;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
void main() { outSurface = vec4(0.0); outColor = vec4(0.04, 0.01, 0.02, 0.55 * max(0.0, 1.0 - dot(vAt, vAt))); }`;

export const paperFragment = COMMON + LIGHTING + VEIL + `
uniform sampler2DArray uAtlas;
uniform vec3 uHero;
uniform vec4 uSkyOrb;                 /* mặt trời, mặt trăng trên nền ngoài cửa: y, z, bán kính, độ phủ của trời (0..1) */
uniform vec3 uSkyTop, uSkyLow, uSkyGlow;
uniform float uSkyAt;                 /* phía sau mặt phẳng x này là ngoài trời */
uniform vec4 uClock;                  /* tâm mặt đồng hồ (quay về phía -x), w là bề ngang; w = 0 thì phòng không có đồng hồ */
uniform float uClockTall;
uniform vec4 uDigits;
uniform vec3 uClockColor;
/* Một chữ số bảy vạch trong ô 0..1; vạch a..g là các bit 1,2,4..64. */
float segments(vec2 p, int digit) {
  int on = digit == 0 ? 63 : digit == 1 ? 6 : digit == 2 ? 91 : digit == 3 ? 79 : digit == 4 ? 102 : digit == 5 ? 109 : digit == 6 ? 125 : digit == 7 ? 7 : digit == 8 ? 127 : 111;
  float lit = 0.0;
  for (int i = 0; i < 7; i++) {
    if ((on >> i & 1) == 0) continue;
    vec2 c = i == 0 ? vec2(.5, .93) : i == 1 ? vec2(.88, .72) : i == 2 ? vec2(.88, .28) : i == 3 ? vec2(.5, .07) : i == 4 ? vec2(.12, .28) : i == 5 ? vec2(.12, .72) : vec2(.5, .5);
    vec2 half_ = i == 0 || i == 3 || i == 6 ? vec2(.34, .08) : vec2(.13, .19);
    vec2 d = abs(p - c) - half_;
    lit = max(lit, step(max(d.x, d.y), 0.0));
  }
  return lit;
}
in vec3 vPos, vNormal;
in vec3 vUv;
flat in float vFade;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
void main() {
  if (vFade > 0.01) {
    float d = length((gl_FragCoord.xy - uHero.xy) / uHero.z);
    float keep = mix(1.0, 0.1, vFade * (1.0 - smoothstep(0.5, 1.0, d)));
    float noise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (noise > keep) discard;
  }
  vec4 paint = texture(uAtlas, vUv);
  vec3 n = normalize(vNormal);
  if (dot(n, uEye - vPos) < 0.0) n = -n;
  vec3 color = paint.rgb * mix(lightAt(vPos, n), vec3(1.4), paint.a);
  float glow = paint.a;
  if (vPos.x > uSkyAt && uSkyOrb.w > 0.0) { // ngoài cửa sổ: trời ban ngày phủ lên tranh đêm, dáng nhà cửa vẫn còn
    vec3 sky = mix(uSkyLow, uSkyTop, smoothstep(0.5, 1.6, vPos.z));
    float shape = dot(paint.rgb, vec3(0.3, 0.59, 0.11)), far = 1.0 - smoothstep(0.1, 0.2, shape);
    vec3 day = mix(sky * (0.45 + shape * 1.1), sky, far);
    day = mix(day, uSkyGlow, smoothstep(uSkyOrb.z, uSkyOrb.z * 0.82, distance(vPos.yz, uSkyOrb.xy)) * far);
    color = mix(color, day, uSkyOrb.w);
    glow = mix(glow, 1.0, uSkyOrb.w);
  } else if (uSkyOrb.z > 0.0 && vPos.x > uSkyAt) color = mix(color, uSkyGlow, smoothstep(uSkyOrb.z, uSkyOrb.z * 0.82, distance(vPos.yz, uSkyOrb.xy)) * step(dot(paint.rgb, vec3(0.3, 0.59, 0.11)), 0.16));
  if (uClock.w > 0.0 && abs(vPos.x - uClock.x) < 0.006) {
    vec2 face = vec2((vPos.y - uClock.y) / uClock.w, (vPos.z - uClock.z) / uClockTall) + 0.5;
    if (face.x > 0.0 && face.x < 1.0 && face.y > 0.0 && face.y < 1.0) {
      float x = face.x * 4.6 - 0.05, at = x > 2.3 ? x - 0.4 : x; // bốn ô số, giữa là dấu hai chấm
      int i = int(floor(at));
      vec2 p = vec2((at - floor(at) - 0.12) / 0.76, (face.y - 0.14) / 0.72);
      float lit = i >= 0 && i < 4 && p.x > 0.0 && p.x < 1.0 && p.y > 0.0 && p.y < 1.0 ? segments(p, int(i == 0 ? uDigits.x : i == 1 ? uDigits.y : i == 2 ? uDigits.z : uDigits.w)) : 0.0;
      lit = max(lit, step(abs(x - 2.3), 0.09) * step(abs(abs(face.y - 0.5) - 0.17), 0.07));
      color = mix(color * 0.35, uClockColor, lit);
      glow = max(glow, lit);
    }
  }
  float seen = seenAt(vPos);
  outColor = vec4(mix(uHide, finish(color, vPos, glow), seen), 1.0);
  outSurface = vec4(n * 0.5 + 0.5, 0.5) * step(0.5, seen);
}`;

export const shadowVertex = COMMON + `
layout(location=0) in vec3 aPos;
uniform mat4 uView, uModel;
void main() { gl_Position = uView * uModel * vec4(aPos, 1.0); }`;

export const shadowFragment = COMMON + `void main() {}`;

export const groundVertex = COMMON + `
layout(location=0) in vec2 aCorner;
uniform mat4 uView;
uniform vec3 uFocus;
out vec3 vPos;
void main() {
  vPos = vec3(floor(uFocus.xy) + aCorner * 160.0, 0.0);
  gl_Position = uView * vec4(vPos, 1.0);
}`;

export const groundFragment = COMMON + LIGHTING + VEIL + `
uniform vec3 uGround;
uniform float uGrid;
in vec3 vPos;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
vec2 hash(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
void main() {
  vec2 q = vPos.xy * 1.7, cell = floor(q);
  float first = 9.0, second = 9.0, tone = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = cell + vec2(x, y);
    float d = length(c + hash(c) - q);
    if (d < first) { second = first; first = d; tone = hash(c + 7.0).x; } else second = min(second, d);
  }
  float detail = exp(-length(vPos - uEye) * 0.03);
  vec3 color = uGround * (0.95 + (tone - 0.5) * 0.35 * detail) * (1.0 - 0.3 * detail * (1.0 - smoothstep(0.02, 0.1, second - first)));
  color *= lightAt(vPos, vec3(0.0, 0.0, 1.0));
  vec2 g = abs(fract(vPos.xy - 0.5) - 0.5) / max(fwidth(vPos.xy), 1e-5);
  float line = 1.0 - min(min(g.x, g.y), 1.0);
  color = mix(color, color * 0.55, line * uGrid * detail);
  outColor = vec4(mix(uHide, finish(color, vPos, 0.0), seenAt(vPos)), 1.0);
  outSurface = vec4(0.5, 0.5, 1.0, 0.25);
}`;

export const skyVertex = COMMON + `
layout(location=0) in vec2 aCorner;
out vec2 vAt;
void main() { vAt = aCorner; gl_Position = vec4(aCorner, 0.9999, 1.0); }`;

export const skyFragment = COMMON + `
uniform vec3 uTop, uBottom;
uniform float uHorizon, uVignette, uCinematic;
in vec2 vAt;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
void main() {
  outSurface = vec4(0.0);
  float t = smoothstep(uHorizon - 0.1, uHorizon + 1.1, vAt.y);
  vec2 c = vAt * 0.5;
  vec3 sky = mix(uBottom, uTop, t);
  sky = mix(sky, sky * vec3(1.07, 0.99, 0.91) + vec3(0.012, 0.004, 0.0), uCinematic);
  outColor = vec4(sky * (1.0 - dot(c, c) * uVignette), 1.0);
}`;

export const glowVertex = COMMON + `
layout(location=0) in vec2 aCorner;
uniform mat4 uView;
uniform vec3 uCenter, uRight, uUp;
uniform float uSize;
out vec2 vAt;
void main() { vAt = aCorner; gl_Position = uView * vec4(uCenter + (uRight * aCorner.x + uUp * aCorner.y) * uSize, 1.0); }`;

export const glowFragment = COMMON + `
uniform vec3 uColor;
in vec2 vAt;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 outSurface;
void main() {
  outSurface = vec4(0.0);
  float d = max(0.0, 1.0 - length(vAt));
  outColor = vec4(uColor * d * d * d * 0.55, 1.0);
}`;

export const lineVertex = COMMON + `
layout(location=0) in vec3 aPos;
uniform mat4 uView;
void main() { gl_Position = uView * vec4(aPos, 1.0); gl_Position.z -= 0.002 * gl_Position.w; }`;

export const lineFragment = COMMON + `
uniform vec3 uColor;
out vec4 outColor;
void main() { outColor = vec4(uColor, 1.0); }`;
