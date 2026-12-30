/* cards.js: draws many small cards of simulated fire and smoke (WebGL2, plain JS, no dependencies).

   HOW TO USE
     const fire = await FireCards.load(gl, 'path/to/folder/');        // reads flame.json and the three .webp files next to it
     const prog = FireCards.program(gl);                              // or compile FireCards.VERT and FireCards.FRAG yourself
     const set  = fire.cards(new Float32Array([ x, y, t0, life,  height, fire.seq('lick1'), 1, 1,   ...more cards... ]));
     1. Bind a cleared RGBA16F framebuffer (1.25 to 1.5 px per CSS px is enough), blend on, blendFunc(ONE, ONE).
     2. fire.bind(prog, { view: [cssWidth, cssHeight], scale: bufferPxPerCssPx, T });     // program, three textures (units 0..2), uniforms
        fire.draw(set);                                               // one instanced call for all cards
        fire.draw(set, count, first);                                 // or only a run of them: sort by t0 and pass the living ones
     3. Turn blend off and run your full-screen pass.  Paste FireCards.COMPOSITE into its fragment shader and write
           vec4 f = fire(texture(uSums, uv), textureLod(uSums, uv, 6.), palette, pageBrightness);  // palette 0 red, 1 blue, 2 purple
              // premultiplied colour + opacity.  The second argument is a blurred copy of the sums (generateMipmap, LINEAR_MIPMAP_LINEAR), 64 buffer
              // px wide (level 6; level 5 works too and gives a wall of fire a little less light and shade).
              // pageBrightness = brightness of the picture behind this very pixel, 0..1.  In front of a white page thin fire must be orange and solid;
              // see-through it looks like a salmon veil.  In front of char it may be deep red.  This number decides which of the two is drawn, so do
              // pass it.  If you have only one number for the whole screen, keep it at .2 or more for as long as unburnt paper is in view.
              // Shorter forms: fire(sums, around, palette) and fire(sums, palette)
           vec4 s = smoke(texture(uSums, uv), 1. - pageBrightness);   // premultiplied as well
           rgb = page * (1. - s.a) + s.rgb;  rgb = rgb * (1. - f.a) + f.rgb;

   ONE CARD = two vec4 (a third one is optional: fire.cards(data, 12))
     location 0   base x, base y (CSS px, y down), t0 (film second of birth), life (seconds)
     location 1   height (CSS px from the base to the top of a tall tongue when the flame is full grown.  Single tongues of a wall go up to
                  1.15 times as high.  For a burst it is the height of the ball when it is fullest: its last tongues rise to about 1.2 times that),
                  sequence number, mirror, strength
     location 2   lean, attached piece, front, drift        leave this array disabled if you do not need it (then all 0)
        mirror    +1 or -1; other sizes also scale the width, so -.8 .. 1.2 gives cheap extra variety
        strength  multiplies the optical thickness: 1 = as simulated, .5 = thin veil, 1.5 = heavy
        lean      sideways bend of the tip, as a fraction of the height (grows with the square of the height)
        piece     0, or the number of a moving piece the base is attached to, if you define PIECES (see VERT)
        front     0 = behind, 1 = in front; only decides which of the two thickness sums receives the card
        drift     speed of the base in CSS px per second, down (negative = climbs with the burning edge)
     A card is a pure function of T - t0, so film time can run backwards.  Outside its life it costs 45 vertices and no pixels.

   SUMS (what the half-float buffer holds)
     r = optical thickness of the flames behind     b = the same for the flames in front (front = 1)
     g = optical thickness * heat, both layers      a = optical thickness of smoke
     (g is slightly negative in the clear blue foot of a flame: use max(g, 0.) for light)
     g is also a good source for the light that the fire throws on its surroundings.

   GOOD VALUES
     life    FireCards.life(height): real small flames flicker faster.  About .9 s at 60 px, 1.4 s at 150 px, 2.3 s at 380 px.
             With it the tips rise and break off about 10 times a second at 40 px, 8 times at 60 px, 5 times at 150 px, 4 to 5 times at 200 px.
             A shorter life is a quicker fire: 3/4 of it gives about 13, 11, 7 and 6 times a second.
     sequence by size: 'lick' up to 220 px, 'wall' above that; 'burst' once at each ignition; 'smoke' where an edge went out.
             Small fire is smooth and pointed, big fire is torn and full of thin bright sheets.  So a 'lick' lower than about 88 px (somewhere
             between 75 and 101, different for every card) shows by itself the small flame with the same number, 'wisp1' to 'wisp4'.
             Those four can also be asked for by name; then they are shown at any height.
     Single flames ('lick' and 'wisp1' to 'wisp4') begin low and grow out of the edge by themselves during the first third of their life, and they
             leave the edge and burn out at its end.  So do not animate their height or strength.
     base    the foot of real fire is clear: the visible fire begins 5 to 10 CSS px above the base point (walls of 300 px and more: 15 to 25).
             Put the base point on the burnt side of the edge, a few px below the line from which the fire seems to come.
     burst   is quick: a third of its height after 1/29 of its life, fullest after a quarter, torn to pieces after half, the rest is a
             small fire on the ground.  Life 0.9 to 1.2 s.  Let it begin at the very moment of the ignition, do not skip its beginning.
     Neighbouring walls: spacing = usable width (FireCards.width) for an even front; the sides are cross-fade ramps.  The base of a wall
             waves by up to an eighth of its height, the same way for all cards at one place of the page, so a row does not end in a straight line.
     Flames drawn larger than their frames (at 1.25 buffer px per CSS px: walls and licks above 160 px, bursts above 145 px) get a cubic
             filter and, on top, a fine pattern of thin bright sheets that climbs with the gas ("detail" in flame.json): they stay crisp at
             3 device px per CSS px.                                                                                                        */
(function (root) {
  'use strict';

  const VERT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec4 aCard;  // base x, base y, t0, life
layout(location=1) in vec4 aLook;  // height, sequence, mirror, strength
layout(location=2) in vec4 aMore;  // lean, piece, front, drift
uniform vec2 uView;     // picture size in CSS px
uniform float uT;       // film time, s
uniform float uScale;   // buffer px per CSS px
uniform sampler2D uInfo, uMove; // tables made by FireCards.load
uniform vec4 uMoveK;    // motion tiles: columns, 1 / width, 1 / height, 1 / scale
out highp vec4 vAt;           // atlas position of this point in frame A (xy) and frame B (zw), texels
flat out highp vec4 vA, vB;   // limits of the two frames in the atlas
flat out highp vec4 vHot;     // where their heat planes sit
flat out highp vec4 vPage;    // atlas pages: thickness A, B, heat A, B
flat out highp vec3 vS;       // size of the heat planes (1/3 of the thickness planes), amount of blue gas at the foot (only small flames show it), unevenness of the base (walls)
flat out highp vec4 vK;       // blend A to B, strength, level of detail (negative = enlarged), kind (0 back fire, 1 front fire, 2 smoke)
flat out highp vec4 vTile;    // the fine pattern in the atlas: page, x, y, size
out highp vec3 vFine;         // position in it (it climbs with the gas) and its strength: only flames that are drawn larger than their frames need it
out highp vec4 vFoot;         // height above the base and position along it (1 = height of the clear foot), phase, place on the page (CSS px)
vec4 info(int i) { return texelFetch(uInfo, ivec2(i & 255, i >> 8), 0); }
vec2 move(int f, vec2 p) {    // displacement from frame f to f + 1, as a fraction of the frame
  int c = int(uMoveK.x + .5); vec2 g = clamp(p, 0., 1.) * vec2(4., 8.) + vec2(f % c * 5, f / c * 9) + .5;
  return (vec2(textureLod(uMove, g * uMoveK.yz, 0.).r, textureLod(uMove, (g + vec2(float(c * 5), 0.)) * uMoveK.yz, 0.).r) * 255. - 128.) * uMoveK.w;
}
#ifdef PIECES
uniform vec4 uPiece[PIECES], uPivot[PIECES]; // piece n: shift x, y, sin, cos; pivot x, y
#endif
void main() {
  float u = (uT - aCard.z) / aCard.w; gl_Position = vec4(2., 2., 2., 1.);
  vAt = vA = vB = vHot = vPage = vK = vec4(0.); vFoot = vec4(9.); vFine = vec3(0.); vS = vec3(.5, 0., 0.); vTile = info(255);
  if (u <= 0. || u >= 1.) return;
  int s = int(aLook.y + .5); vec4 tw = info(128 + s); if (aLook.x < tw.y * (.85 + .3 * fract(aCard.x * .37 + aCard.z * 1.7))) { s = int(tw.x + .5); tw = info(128 + s); }  // low cards take the small-flame version (y = 0: there is none)
  float H = aLook.x, x = 1. - min(u / max(tw.w, 1e-3), 1.); H *= 1. - .92 * x * x;   // single flames grow out of the edge during the first part (w) of their life
  vec4 q = info(2 * s), r = info(2 * s + 1);      // q: first frame, count, frame w, h    r: base x, y, reach (negative = smoke), height of the clear foot
  float p = u * (q.y - 1.), k = min(floor(p), q.y - 2.), f = p - k; int n = int(q.x + k + .5), o = 256 + 4 * n;
  vec4 a0 = info(o), a1 = info(o + 1), a2 = info(o + 2), cv = info(o + 3), b0 = info(o + 4), b1 = info(o + 5), b2 = info(o + 6);
  if (cv.z <= cv.x) return;                                                   // both frames empty
  vec2 P = mix(cv.xy, cv.zw, vec2(gl_VertexID % 5, gl_VertexID / 5) / vec2(4., 8.)), F = move(n, P); // point in the frame, y down
  vAt = vec4((P - F * f) * q.zw - a1.yz + a0.yz, (P + F * (1. - f)) * q.zw - b1.yz + b0.yz);
  float px = H * abs(r.z) / r.y, lg = log2(q.w / max(px * uScale, 1.)) - .25, e = .5 * exp2(clamp(lg, 0., 2.5));  // px: height of the whole frame, CSS px
  vA = vec4(a0.yz + e, a0.yz + max(vec2(a0.w, a1.x) - e, e)); vB = vec4(b0.yz + e, b0.yz + max(vec2(b0.w, b1.x) - e, e));
  vS = vec3(max(a2.w, b2.w), .05 * (1. - smoothstep(60., 130., H)), tw.z); vHot = vec4(a2.yz - a0.yz * vS.x, b2.yz - b0.yz * vS.x); vPage = vec4(a0.x, b0.x, a2.x, b2.x);
  vK = vec4(f, aLook.w, clamp(lg, -2.5, 2.5), r.z < 0. ? 2. : aMore.z > .5 ? 1. : 0.);
  vec2 d = (P - r.xy) * vec2(q.z / q.w * aLook.z, 1.) * px, b = aCard.xy + vec2(0., aMore.w * (uT - aCard.z)); float up = max(-d.y, 0.);
  vFine = vec3(fract(aCard.z * vec2(3.1, 5.7) + aCard.x * .37) + (d + vec2(0., p * .07 * px)) * 1.25 / vec2(vTile.w, 2. * vTile.w), smoothstep(.35, 1.5, -lg) * smoothstep(.02, .22, up / H));
  d.x += aMore.x * up * up / H; if (r.w > 0.) vFoot = vec4(vec2(-d.y, d.x) / (H * r.w), aCard.x * .7 + aCard.z * 9. + u * 2., aCard.x + d.x);
#ifdef PIECES
  int g = int(aMore.y + .5); if (g > 0) { vec4 m = uPiece[g]; vec2 v = uPivot[g].xy, w = b - v; b = v + vec2(w.x * m.w - w.y * m.z, w.x * m.z + w.y * m.w) + m.xy; }
#endif
  d += b; gl_Position = vec4(d.x / uView.x * 2. - 1., 1. - d.y / uView.y * 2., 0., 1.);
}`;

  const FRAG = `#version 300 es
precision highp float; precision mediump sampler2DArray;
uniform sampler2DArray uAtlas;
in highp vec4 vAt; flat in highp vec4 vA, vB, vHot, vPage, vK; flat in highp vec3 vS; in highp vec4 vFoot; in highp vec3 vFine; flat in highp vec4 vTile; out vec4 o;
float at(vec2 p, float k) { return textureLod(uAtlas, vec3(p, k), 0.).r; }
float tap(vec2 p, float k, float lod, float big) {                              // enlarged flames get a cubic filter (four taps): no stair-steps and no grid
  if (big <= 0.) return textureLod(uAtlas, vec3(p / 2048., k), lod).r;
  vec2 q = p - .5, i = floor(q), f = q - i, g = 1. - f, u = g * g * g / 6., v = (4. - 6. * f * f + 3. * f * f * f) / 6. + u, w = f * f * f / 6.;
  vec4 h = vec4(i + .5 - u / v, i + 1.5 + w / (1. - v)) / 2048.;
  return mix(mix(at(h.zw, k), at(h.xw, k), v.x), mix(at(h.zy, k), at(h.xy, k), v.x), v.y);
}
void main() {
  vec2 a = clamp(vAt.xy, vA.xy, vA.zw), b = clamp(vAt.zw, vB.xy, vB.zw); float f = vK.x, lod = max(vK.z, 0.), big = max(-vK.z - .3, 0.), q = 0.;
  if (big > 0.) { q = textureLod(uAtlas, vec3(a / 2048., vPage.x), 2.).r * (1. - f) * min(vA.z - vA.x, 1.) + textureLod(uAtlas, vec3(b / 2048., vPage.y), 2.).r * f * min(vB.z - vB.x, 1.); if (q <= 0.) discard; }   // the surroundings; empty ones cost nothing more
  vec2 ea = min(a - vA.xy, vA.zw - a), eb = min(b - vB.xy, vB.zw - b);          // exactly 0 at the border of a frame, whatever the picture decoder does
  float A = tap(a, vPage.x, lod, big) * clamp(min(ea.x, ea.y), 0., 1.), B = tap(b, vPage.y, lod, big) * clamp(min(eb.x, eb.y), 0., 1.), da = A * (1. - f), db = B * f;
  float s = max(A, B), m = min(A, B), x = 1. - m / max(s, 1e-4), z = A > B ? f : 1. - f; z *= sqrt(z);   // x: 1 where only one of the two frames has fire.  There it does not fade like a ghost, it burns through, thin places first
  float d = max(mix(da + db, m + max(s - m - z, 0.) / max(1. - z, .4), vK.w > 1.5 ? 0. : .55 * x * x) - .007, 0.); if (d <= 0.) discard;
  float n = 0.; if (big > 0. && vK.w < 1.5) {                                                // an enlarged flame: a little local contrast and steeper edges keep its tongues crisp
    d = clamp(d + d * (1. - q / max(da + db, 1e-4)) * .45 * big, 0., .985);
    n = (textureLod(uAtlas, vec3((fract(vFine.xy) * vTile.w + vTile.yz) / 2048., vTile.x), 0.).r - .5) * 6. * vFine.z;   // thin bright sheets of gas, finer than the stored frames
    d *= smoothstep(.05 * big, .24 * big + .002, d * (1. + .35 * max(n, -1.6))); if (d <= 0.) discard;
  }
  float t = -log(1. - min(d, .985)) * vK.y * exp2(.42 * n);                                    // stored 1 - exp(-t)
  if (vK.w > 1.5) { o = vec4(0., 0., 0., t * smoothstep(0., 1., vFoot.x)); return; }
  float lh = max(lod + log2(vS.x), 0.), ha = textureLod(uAtlas, vec3((a * vS.x + vHot.xy) / 2048., vPage.z), lh).r, hb = textureLod(uAtlas, vec3((b * vS.x + vHot.zw) / 2048., vPage.w), lh).r;
  float h = (ha * da + hb * db) / max(da + db, 1e-4);
  float w = 0., e = 9.; if (vFoot.x < 2.4 + vS.z) { // clear foot, in uneven arches.  Under a single flame it rises towards the sides, so that the flame ends round and not in two prongs.
    // The base of a wall (vS.z > 0) waves instead, the same way for all cards at one place: a row of them must not end in one straight line
    e = vFoot.x - (vS.z > 0. ? vS.z * (.5 + .3 * sin(vFoot.w * .052 + 1.9 * sin(vFoot.w * .017)) + .2 * sin(vFoot.w * .131 + 2.1 + 1.4 * sin(vFoot.w * .043))) : min(2.2 * vFoot.y * vFoot.y, .9));
    w = 1. - smoothstep(0., .6 + .8 * abs(sin(vFoot.y * 1.6 + vFoot.z + .8 * sin(vFoot.y * .7 + vFoot.z * 1.7))), e);
  }
  float v = 1. - w, y = t * v * v, g = y * h - t * w * w * vS.y * smoothstep(0., .5, e);     // it thins out softly; at the very bottom faintly blue gas (kept as a little negative heat)
  o = vK.w > .5 ? vec4(0., g, y, 0.) : vec4(y, g, 0., 0.);
}`;

  const COMPOSITE = `
// colour of fire: 0 = cool rim, 1 = hot core
vec3 fireRamp(float k, int pal) {
  vec3 a = vec3(.82, .11, .03), b = vec3(1., .40, .04), c = vec3(1., .77, .16), d = vec3(1., .97, .80);
  if (pal == 1) { a = vec3(.05, .20, .88); b = vec3(.05, .48, 1.); c = vec3(.35, .82, 1.); d = vec3(.93, .99, 1.); }
  else if (pal == 2) { a = vec3(.42, .08, .86); b = vec3(.78, .22, 1.); c = vec3(1., .62, .96); d = vec3(1., .95, 1.); }
  k = clamp(k, 0., 1.); return k < .38 ? mix(a, b, k / .38) : k < .70 ? mix(b, c, (k - .38) / .32) : mix(c, d, (k - .70) / .30);
}
// sums of the card pass -> premultiplied colour and opacity.
// around = the same sums averaged over some 50 CSS px (a mip level).  Like a camera, the exposure follows the brightness of the
//          neighbourhood, so tongues and gaps stay visible where a hundred cards lie on top of each other.
// page   = brightness of what lies behind, 0 black .. 1 white.  In front of white the thin rims turn from red to orange (red veils would look pink).
vec4 fire(vec4 s, vec4 around, int pal, float page) {
  float t = s.r + s.b, e = max(s.g, 0.); vec4 o = vec4(0.);
  if (t > .003) {
    float h = clamp(s.g / t, 0., 1.), k = pow(2.3 * e / (1. + 1.15 * max(around.g, 0.)), 1.4); k /= k + .6;  // thin or cool = red, deep and hot = white, with a soft shoulder: the core keeps its drawing
    k = max(k * mix(.80, 1.12, smoothstep(.15, .85, h)), mix(.44, .42, page) * smoothstep(.1, .65, h));    // even a thin veil of hot fire is orange, not red
    float a = (1. - exp(-2.9 * t)) * smoothstep(0., .14, t) * mix(mix(.55, .92, page), 1., smoothstep(.0, .25, h)), w = smoothstep(0., .6, page), q = smoothstep(.04, .34, h), c = w * (1. - a * a * a * a);
    a = mix(a, smoothstep(mix(.48, .12, q), mix(.97, .85, q), a), w);   // before a bright page there are no half-transparent veils: thin cool fire simply cannot be seen there
    o = vec4(mix(fireRamp(k, pal), fireRamp(max(k, mix(.50, .60, smoothstep(.1, .4, h))), pal), c) * a, a);
  }
  float b = clamp(-s.g * 12., 0., .15) * (1. - .5 * page); vec3 c = pal == 0 ? vec3(.24, .42, 1.) : pal == 1 ? vec3(.30, .55, 1.) : vec3(.48, .34, 1.); // clear blue foot
  return o + vec4(c * b, b * .55) * (1. - o.a);
}
vec4 fire(vec4 s, vec4 around, int pal) { return fire(s, around, pal, .3); }
vec4 fire(vec4 s, int pal) { return fire(s, s * .5, pal, .3); }
// dark = 1 - brightness of the page behind.  Smoke shows light grey on a dark page and brownish grey on a white one, never the tone of the page itself
vec4 smoke(vec4 s, float dark) { float k = smoothstep(.22, .50, dark), a = (1. - exp(-.9 * s.a)) * mix(.62, .85, k); return vec4(mix(vec3(.43, .41, .39), vec3(.64, .625, .61), k) * a, a); }
`;

  const image = async url => {
    const b = await (await fetch(url)).blob();
    try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { /* older engines */ }
    const i = new Image(), u = URL.createObjectURL(b); i.src = u; try { await i.decode(); } finally { URL.revokeObjectURL(u); } return i;
  };
  const program = (gl, defs = '') => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT.replace('\n', '\n' + defs + '\n')], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('fire cards: ' + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(h => gl.getShaderInfoLog(h)).join('\n'));
    return p;
  };
  const load = async (gl, dir = '') => {
    const J = await (await fetch(dir + 'burn-fire.json')).json(), [A, B, M] = await Promise.all([...J.files, J.motion.file].map(f => image(dir + f)));
    const f = make(gl, J, [A, B], M); for (const i of [A, B, M]) if (i.close) i.close(); return f;
  };
  // the same with files that are already decoded (images or ImageBitmaps)
  const make = (gl, J, pages, motion) => {
    const [aw, ah] = J.atlas, tx = (t, min) => { const x = gl.createTexture(); gl.bindTexture(t, x); gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? gl.NEAREST : gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
    gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const atlas = tx(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 4, gl.R8, aw, ah, 2);
    pages.forEach((p, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, aw, ah, 1, gl.RED, gl.UNSIGNED_BYTE, p)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    const move = tx(gl.TEXTURE_2D, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, motion); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    // table: row 0 = sequences (2 texels each), then 4 texels per frame
    const N = J.sequences.reduce((n, s) => n + s.count, 0), rows = 1 + Math.ceil((N * 4 + 8) / 256), T = new Float32Array(256 * rows * 4);
    J.sequences.forEach((s, i) => {
      T.set([s.small ? J.sequences.findIndex(q => q.name === s.small.seq) : 0, s.small ? s.small.below : 0, s.uneven || 0, s.grow || 0], (128 + i) * 4);
      T.set([s.first, s.count, s.w, s.h, s.base[0], s.base[1], (s.planes.length < 2 ? -1 : 1) * (s.reach || 1), s.foot || 0], i * 8);
      s.frames.forEach((f, k) => { const e = !f[3], o = (256 + 4 * (s.first + k)) * 4; // an empty frame: its limits coincide, so the shader draws nothing of it
        T.set(e ? [0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0] : [f[0], f[1], f[2], f[3], f[4], f[5], f[6], 0, Math.floor(f[7] / aw), f[7] % aw, f[8], 1 / (s.heat || 2)], o); T.set(f.slice(9, 13).map(v => v / 1000), o + 12); });
    });
    T.set(J.detail, 255 * 4);
    const info = tx(gl.TEXTURE_2D, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, rows, 0, gl.RGBA, gl.FLOAT, T);
    const ix = new Uint8Array(4 * 8 * 6); for (let y = 0, i = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const v = y * 5 + x; ix.set([v, v + 1, v + 5, v + 5, v + 1, v + 6], i); i += 6; }
    const ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    const locs = new Map(), names = J.sequences.map(s => s.name);
    return {
      meta: J, names, seq: n => names.indexOf(n), textures: { atlas, info, move },
      // Float32Array of cards -> { vao, count, buffer }.  floats = 8 (two vec4) or 12 (with lean, piece, front, drift)
      cards(data, floats = 8, usage = gl.STATIC_DRAW) {
        const vao = gl.createVertexArray(), buffer = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        for (let i = 0; i < floats / 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, floats * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return { vao, buffer, count: data.length / floats, stride: floats * 4 };
      },
      // view = [width, height] of the picture in CSS px, scale = buffer px per CSS px, T = film time.  unit = first of three texture units
      bind(p, { view, scale, T, unit = 0 }) {
        gl.useProgram(p); gl.vertexAttrib4f(2, 0, 0, 0, 0); let L = locs.get(p); if (!L) { L = {}; for (const n of ['uView', 'uT', 'uScale', 'uInfo', 'uMove', 'uMoveK', 'uAtlas']) L[n] = gl.getUniformLocation(p, n); locs.set(p, L); }
        [[gl.TEXTURE_2D_ARRAY, atlas, L.uAtlas], [gl.TEXTURE_2D, info, L.uInfo], [gl.TEXTURE_2D, move, L.uMove]].forEach(([t, x, l], i) => { gl.activeTexture(gl.TEXTURE0 + unit + i); gl.bindTexture(t, x); gl.uniform1i(l, unit + i); });
        gl.uniform2f(L.uView, view[0], view[1]); gl.uniform1f(L.uT, T); gl.uniform1f(L.uScale, scale); const [nx, ny] = J.motion.nodes, c = J.motion.columns;
        gl.uniform4f(L.uMoveK, c, 1 / (c * nx * 2), 1 / (Math.ceil(N / c) * ny), 1 / J.motion.scale);
      },
      // all cards, or the run first .. first + count (sort by t0 and pass only the living ones)
      draw(c, count = c.count, first = 0) {
        const at = n => { gl.bindBuffer(gl.ARRAY_BUFFER, c.buffer); for (let i = 0; i < c.stride / 16; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, c.stride, n * c.stride + i * 16); };
        gl.bindVertexArray(c.vao); if (first) at(first); gl.drawElementsInstanced(gl.TRIANGLES, 192, gl.UNSIGNED_BYTE, 0, count); if (first) at(0); gl.bindVertexArray(null);
      },
    };
  };
  // natural life of a card of this height: flicker follows the square root of the size, as in real fire
  const life = h => 1.6 * Math.sqrt(Math.max(h, 12) / 190);
  // width in CSS px that one card of sequence s fills evenly (spacing for a closed front)
  const width = (fire, s, h) => { const q = fire.meta.sequences[s]; return h * (q.reach || 1) / q.base[1] * q.w / q.h * q.usable; };

  const api = { VERT, FRAG, COMPOSITE, load, make, program, life, width };
  root.FireCards = api; if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
