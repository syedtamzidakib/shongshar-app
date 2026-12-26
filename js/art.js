/* Every picture is drawn here in code. Original work, no outside art. Only fixed text lives in this file:
   never pass anything a person typed into it, because the drawings are parsed as markup. */
(function () {
'use strict';
let night = false;
const I = '#2B1B12';
const O = (d, f, w = 2.3) => `<path d="${d}" fill="${f || 'none'}" stroke="${I}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const F = (d, f, o) => `<path d="${d}" fill="${f}"${o ? ` opacity="${o}"` : ''}/>`;
const Ln = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = (x, y, r, f, w = 2.3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${w ? ` stroke="${I}" stroke-width="${w}"` : ''}/>`;
const E = (x, y, a, b, f, w = 2.3) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${w ? ` stroke="${I}" stroke-width="${w}"` : ''}/>`;
const G = (x, y, s, svg, c = '', r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="${c}">${svg}</g></g>`;
const T = (x, y, s, txt, c = '#fff') => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" font-family="Atma" font-weight="700" fill="${c}">${txt}</text>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const DEFS = `<defs>
<radialGradient id="gl"><stop stop-color="#FFE9A0" stop-opacity=".95"/><stop offset=".35" stop-color="#FFC24A" stop-opacity=".5"/><stop offset="1" stop-color="#FF9A2E" stop-opacity="0"/></radialGradient>
<pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2.500" cy="2.500" r="1.300" fill="#fff" opacity=".75"/><circle cx="7" cy="7" r="1.300" fill="#fff" opacity=".75"/></pattern>
<pattern id="buti" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M6 2q3 3 0 7-3-4 0-7z" fill="#FFC928"/></pattern>
<pattern id="chk" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 3h10M3 0v10" stroke="#fff" stroke-width="2" opacity=".55"/></pattern>
<pattern id="str" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M2 0v8" stroke="#fff" stroke-width="1.500" opacity=".6"/></pattern></defs>`;
// Alpona: white rice-paste flowers, also painted on the rickshaw hood.
const petals = (n, r, w, c) => many(n, i => `<path transform="rotate(${360 / n * i})" d="M0 0C${w} ${-r * .45} ${w * .7} ${-r * .8} 0 ${-r}C${-w * .7} ${-r * .8} ${-w} ${-r * .45} 0 0z" fill="${c}"/>`);
const alpona = (r, a = '#fff', b = '#FFC928') => petals(8, r, r * .3, a) + petals(8, r * .55, r * .2, b) + C(0, 0, r * .14, '#CF1F57', 0) + many(8, i => `<circle transform="rotate(${45 * i + 22.5})" cy="${-r * .85}" r="${r * .08}" fill="${a}"/>`);

/* ---- people ---- */
const SK = [['#CE9464', '#A96C40'], ['#BA7E50', '#935A33'], ['#A66B41', '#7E4A29'], ['#D8A477', '#B27C50']];
const hand = (x, y, s, r = 0) => G(x, y, 1, O('M-6-4C-3-8 5-8 7-3 9 3 6 8 0 8S-8 3-6-4z', s, 2) + O('M-6-1C-11-5-9-10-5-7L-2-3', s, 1.8) + Ln('M3-4l3.500 1M4 0h3.500', I, 1.1), '', r);
const arm = (x1, y1, x2, y2, x3, y3, cloth, s, o = {}) => {
  const a = Math.atan2(y3 - y2, x3 - x2) * 57.3;
  return Ln(`M${x2} ${y2}L${x3} ${y3}`, I, 12.5) + Ln(`M${x2} ${y2}L${x3} ${y3}`, s, 8.3) + (o.bangle ? [.55, .7].map(k => Ln(`M${x2 + (x3 - x2) * k - 3.5 * Math.sin(a / 57.3)} ${y2 + (y3 - y2) * k + 3.5 * Math.cos(a / 57.3)}L${x2 + (x3 - x2) * k + 3.5 * Math.sin(a / 57.3)} ${y2 + (y3 - y2) * k - 3.5 * Math.cos(a / 57.3)}`, o.bangle, 2.4)).join('') : '') +
    Ln(`M${x1} ${y1}L${x2} ${y2}`, I, 17.5) + Ln(`M${x1} ${y1}L${x2} ${y2}`, cloth, 13.2) + hand(x3, y3, s, a);
};
const MOUTH = {
  laugh: O('M-9 11Q0 14 9 11 8 21 0 21-8 21-9 11z', '#8a1f2c', 1.8) + F('M-7.500 12Q0 14.500 7.500 12L7 15Q0 17-7 15z', '#fff') + F('M-4.500 19.500Q0 16 4.500 19.500 0 21.500-4.500 19.500z', '#ff8c8c'),
  smile: Ln('M-7.500 13Q0 19.500 7.500 13', I, 2.2) + Ln('M-9.500 12l2.500 1.500M9.500 12L7 13.500', I, 1.4), worry: Ln('M-6 17Q-2 12.500 1 15.500T7 14.500', I, 2.2), eat: E(1, 15, 3.4, 4, '#8a1f2c', 1.8)
};
const JAW = { round: 'M0-24C-17-24-22-12-21 2-20 16-11 25.500 0 25.500S20 16 21 2C22-12 17-24 0-24z', long: 'M0-24C-16-24-21-12-20 2-19.500 15-9 29 0 29S19.500 15 20 2C21-12 16-24 0-24z', kid: 'M0-24C-18-24-24-11-23 4-22 18-11 24 0 24S22 18 23 4C24-11 18-24 0-24z', wide: 'M0-24C-18-24-23-12-22 2-23 17-13 27 0 27S23 17 22 2C23-12 18-24 0-24z' };
function head(o) {
  const [s, d] = SK[o.s || 0], k = o.look || 0, her = o.her, y = o.jaw === 'kid' ? 1.5 : 0;
  const eye = x => `${E(x, -1 + y, 5, 5.6, '#fff', 0)}<circle cx="${x + k}" cy="${-.6 + y}" r="4" fill="#4a2716"/><circle cx="${x + k}" cy="${-.6 + y}" r="2.200" fill="#160c06"/><circle cx="${x + k + 1.4}" cy="${-2.4 + y}" r="1.300" fill="#fff"/>` + Ln(`M${x - 5.6} ${-1.5 + y}Q${x} ${-9 + y} ${x + 5.6} ${-1.5 + y}`, I, 2.3) + (her ? Ln(x < 0 ? `M${x - 5.6} ${-1.5 + y}l-3-2.500` : `M${x + 5.6} ${-1.5 + y}l3-2.500`, I, 1.9) : '');
  const brow = o.mood === 'worry' ? 'M-15-11Q-10-15.500-4-15M4-15Q10-15.500 15-11' : 'M-15-11.500Q-9-16.500-4-13M4-13Q9-16.500 15-11.500';
  return C(-21.500, 2, 5, s, 2) + C(21.500, 2, 5, s, 2) + Ln('M-23 1q2 1 1 3M23 1q-2 1-1 3', d, 1.3) + O(JAW[o.jaw || 'round'], s) + F('M20 3C20 16 11 25 1 25 10 19 15 7 14-9 18-9 20-3 20 3z', d, .32) +
    E(-14, 9, 4.6, 3, '#ef4f5f', 0).replace('/>', ' opacity=".34"/>') + E(14, 9, 4.6, 3, '#ef4f5f', 0).replace('/>', ' opacity=".34"/>') + `<g class="eyes">${eye(-8.500)}${eye(8.500)}</g>` + Ln(brow, o.brow || I, her ? 2 : 2.9) + Ln('M-.5 1.500C1 5 4 8.500-1.500 9', d, 2) + MOUTH[o.mouth || 'smile'];
}
const neck = s => O('M-8.500 17V33Q0 39 8.500 33V17z', SK[s][1]);
function torso(c, o = {}) {
  const w = o.w || 34, d = `M-12 26C-${w - 6} 29-${w} 39-${w + 2} 112H${w + 2}C${w} 39 ${w - 6} 29 12 26 5 36-5 36-12 26z`;
  return O(d, c) + (o.p ? `<path d="${d}" fill="url(#${o.p})"/>` : '') + F(`M${w - 11} 34C${w} 40 ${w} 60 ${w + 1} 111H${w - 12}C${w - 8} 80 ${w - 9} 56 ${w - 11} 34z`, '#000', .1);
}
const shine = Ln('M-13-20Q-7-27 2-27.500', '#7a5a48', 2.6);
const shortHair = O('M-21-1C-28-22-15-34 2-32 19-33 28-20 21-1 20-9 18-14 14-17 5-13-7-13-14-17-18-14-20-9-21-1z', I, 1.4) + shine;
const parted = O('M0-24C-7-15-19-13-21.500 2-29-22-14-33 0-32.500 14-33 29-22 21.500 2 19-13 7-15 0-24z', I, 1.4) + Ln('M0-31.500V-24', '#8a6a55', 1.5) + shine;
const ears = c => C(-22.500, 9.500, 2.700, c, 1.3) + C(22.500, 9.500, 2.700, c, 1.3);
const glasses = c => `<g fill="#fff" fill-opacity=".18" stroke="${c}" stroke-width="2"><circle cx="-8.700" cy="-.500" r="8.200"/><circle cx="8.700" cy="-.500" r="8.200"/></g>` + Ln('M-1-1.500q1-1 2 0', c, 2);
const tupi = (c = '#fff') => O('M-21.500-7C-23-27-12-32 0-32S23-27 21.500-7C8-12-8-12-21.500-7z', c) + Ln('M-19-14Q0-20 19-14', '#0A7480', 2.2) + many(5, i => C(-14 + i * 7, -21 - (i % 4 ? 2 : 0), 1.2, '#FFC928', 0));
const sari = (c, bord, d) => O('M-13 26C-9 42 12 64 35 76L36 112H-8C-11 74-14 48-13 26z', c, 2) + `<path d="M-13 26C-9 42 12 64 35 76L36 112H-8C-11 74-14 48-13 26z" fill="url(#buti)"/>` + Ln('M-13 27C-10 52-8 80-7 110', I, 7) + Ln('M-13 27C-10 52-8 80-7 110', bord, 4.4) + Ln('M-2 62Q12 74 30 82M0 82Q12 92 32 96', d, 1.8);

const P = {
  abbu: (a = '', o = {}) => neck(1) + torso('#17A2B0', { w: 38, p: 'str' }) + O('M-13 26L-5 41 0 36 5 41 13 26 6 24-6 24z', '#E8FBFB', 2) + Ln('M0 38V110', I, 1.6) + many(3, i => C(0, 52 + i * 16, 1.6, '#fff', 1)) + O('M12 58h15v15h-15z', '#118895', 1.7) + head({ s: 1, jaw: 'wide', mouth: 'laugh', ...o }) + O('M0 8.500C-6 4-14 6-17 13-10 14-4 13.500 0 11.500 4 13.500 10 14 17 13 14 6 6 4 0 8.500z', I, 1) + shortHair + a,
  seller: (a = '') => neck(2) + torso('#FFF3D8', { p: 'str' }) + O('M-29 32L-14 26-5 110H-25z', '#E23B3B', 2) + `<path d="M-29 32L-14 26-5 110H-25z" fill="url(#chk)"/>` + head({ s: 2, mouth: 'laugh', look: -1.3 }) + O('M-20 8C-19 25-10 33 0 33S19 25 20 8C16 15 13 12 10 11 9 23-9 23-10 11-13 12-16 15-20 8z', '#F1EEE8', 1.8) + tupi() + a,
  ammu: (a = '', o = {}) => C(12, -27, 11.500, I, 0) + many(4, i => C(3 + i * 6, -36 + (i % 3 ? -1 : 2), 3, '#fff', 1)) + neck(0) + torso('#0E9E62') + sari('#E0245E', '#FFC928', '#a8143f') + head({ s: 0, her: 1, jaw: 'long', ...o }) + parted + C(0, -12, 1.8, '#CF1F57', 0) + ears('#FFC928') + a,
  rahima: (a = '') => O('M-23-6C-30-32-12-39 0-39S30-32 23-6C27 8 34 18 38 32H-38C-34 18-27 8-23-6z', '#8A3FB5') + neck(0) + torso('#FF8B2E', { p: 'dots' }) + O('M-24 28C-10 40 12 40 25 28L37 46V72C14 64-14 50-24 28z', '#8A3FB5', 2) + Ln('M-22 34C-10 52 14 64 36 71', '#FFC928', 3) + head({ s: 0, her: 1, mouth: 'laugh', look: 1.3 }) + O('M0-25C-7-16-18-13-21.500-1-26-22-13-31 0-31S26-22 21.500-1C18-13 7-16 0-25z', I, 1.4) + Ln('M-24.500-4C-29-29-12-36 0-36S29-29 24.500-4', '#FFC928', 3.2) + C(5, 5.500, 1.3, '#FFC928', .8) + a,
  dadi: (a = '') => O('M-23-6C-30-31-12-38 0-38S30-31 23-6C26 8 31 18 36 32H-36C-31 18-26 8-23-6z', '#fff') + neck(3) + torso('#fff') + Ln('M-16 30C-6 50 14 66 36 76', I, 9) + Ln('M-16 30C-6 50 14 66 36 76', '#CF1F57', 6) + Ln('M-16 30C-6 50 14 66 36 76', '#FFC928', 1.6) + head({ s: 3, her: 1, mouth: 'laugh', brow: '#a39d93', look: -1.3 }) + Ln('M-13.500 13q-2.500 3-1 5.500M13.500 13q2.500 3 1 5.500M-5-19q5-2 10 0', '#a26d44', 1.4) + O('M0-25C-8-17-18-13-21.500-2-26-22-13-30 0-30S26-22 21.500-2C18-13 8-17 0-25z', '#DCD9D3', 1.7) + glasses(I) + Ln('M-25-4C-30-29-12-35 0-35S30-29 25-4', I, 6) + Ln('M-25-4C-30-29-12-35 0-35S30-29 25-4', '#CF1F57', 3.6) + a,
  babu: (a = '', o = {}) => neck(0) + torso(o.eid ? '#7BE0C0' : '#FFC928', { w: 29, p: o.eid ? 'dots' : 0 }) + (o.eid ? Ln('M0 36V70', I, 1.5) : Ln('M-26 54h52M-28 70h56M-29 86h58', '#CF1F57', 5.500)) + head({ s: 0, jaw: 'kid', mouth: 'laugh', look: 1.3, ...o }) + (o.eid ? shortHair + tupi() : O('M-23 0C-29-20-17-31 1-31S29-20 23 0C18-12 12-15 7-10 4-15-2-15-5-10-10-15-18-12-23 0z', I, 1.4) + shine) + (o.hat ? O('M-13-27L3-58 16-26C6-31-5-31-13-27z', '#3148C8') + Ln('M-7-35l17 4M-2-45l9 2', '#FFC928', 2.6) + C(3, -59, 4.400, '#CF1F57', 1.8) : '') + a,
  bhai: (a = '') => neck(0) + torso('#0E7A45', { p: 'chk' }) + O('M-12 26L-4 40 0 35 4 40 12 26', '#fff', 1.8) + head({ s: 0, jaw: 'long', mouth: 'laugh', look: 1.3 }) + O('M-21-1C-29-18-24-30-14-32-8-39 10-38 15-32 26-30 28-14 21-1 20-10 16-16 10-17 6-10-2-10-10-18-17-15-20-10-21-1z', I, 1.4) + shine + glasses(I) + a,
  bondhu: (a = '') => neck(1) + torso('#FF7A3D', { p: 'buti' }) + O('M-12 26L0 40 12 26', '#fff', 1.8) + head({ s: 1, look: -1.3 }) + F('M-20 9C-16 29 16 29 20 9 21 20 11 27.500 0 27.500S-21 20-20 9z', I, .28) + many(7, i => C(-19 + i * 6.300, -20 - 7 * Math.sin((i + .5) / 7 * 3.14), 7.500, I, 0)) + O('M-21-1C-23-12-19-17-14-18H14C19-17 23-12 21-1 18-9 15-12 8-13-4-11-12-14-21-1z', I, 1) + shine + a
};

/* ---- things ---- */
const steam = (x, y, s = 1) => G(x, y, s, Ln('M-6 0C-11-6 0-9-5-16M4 0C-1-6 10-9 5-16', '#fff', 3), 'steam');
const note = O('M-21-11C-7-15 7-7 21-11V11C7 15-7 7-21 11z', '#63C98A') + O('M-17-7C-6-10 6-4 17-7V7C6 10-6 4-17 7z', '#A9E8BE', 1.2) + C(0, 0, 6.500, '#fff', 1.5) + `<text y="4.200" text-anchor="middle" font-size="11" font-weight="600" font-family="Hind" fill="${I}">৳</text>`;
const V = {
  begun: O('M-8-2C-13 10-6 22 4 20 14 17 12 4 4-4z', '#7B3FA0', 2) + Ln('M-5 6q-1 6 3 9', '#c08ae0', 2) + O('M-9-1C-7-9 2-11 6-4 2-5-3-4-9-1zM-1-8l2-6', '#4CB04A', 1.8), tomato: C(0, 6, 9, '#F0392B', 1.9) + Ln('M-4 2q2-2 4-2', '#ffb0a0', 2) + O('M-5-2L0 1 5-2 0-6z', '#4CB04A', 1.5),
  alu: E(0, 6, 9, 7, '#D9A860', 1.9) + F('M-3 4h1.500v1.500H-3zM3 8h1.500v1.500H3z', '#8f6328'), lau: O('M-5-14C-9-2-14 4-12 14-9 25 9 25 12 14 14 4 8-2 5-14z', '#A8DB5C', 2) + Ln('M-6 8q0 6 4 8', '#e2f7b8', 2.4) + Ln('M0-14l2-7', '#3f7d2c', 3.4), komla: C(0, 6, 9, '#FF9A1F', 1.9) + F('M-1-3q5-5 8-1-4 4-8 1z', '#4CB04A'),
  ilish: O('M-24 0C-13-13 9-12 19 0 9 12-13 13-24 0z', '#C9E3EF', 2) + F('M-20-3C-10-12 8-11 18-1 6-5-8-5-20-3z', '#5C93B8') + O('M17 0L30-10C27-3 27 4 30 10z', '#8DB9D2', 1.9) + C(-15, -1, 2.6, '#fff', 1.4) + C(-15, -1, 1, I, 0) + Ln('M-9-6q4 6 0 12M0-6q4 6 0 12M8-4q3 4 0 9', '#6c9db8', 1.5)
};
const pile = [[-16, 0], [0, 0], [16, 0], [-8, -11], [8, -11], [0, -21]], heap = (x, y, k, s) => s.map(p => G(x + p[0], y + p[1], p[2] || 1, V[k])).join('');
const cha = x => O(`M${x - 10} 130H${x + 10}L${x + 7} 149H${x - 7}z`, '#ffffffcc', 2) + O(`M${x - 8.500} 134H${x + 8.500}L${x + 6.500} 147H${x - 6.500}z`, '#D2752C', 1.2) + steam(x, 125);
const candle = (x, y, s = 1) => G(x, y, s, O('M-5 0h10v20H-5z', '#FFF6DE', 1.9) + O('M-10 20h20l-3 5H-7z', '#C98544', 1.8) + O('M0-1c-6-5 0-13 0-13s6 8 0 13z', '#FFC928', 1.5));
const harik = (x, y, s = 1) => G(x, y, s, Ln('M-9 4C-14-22 14-22 9 4', I, 2) + O('M-7-6h14l-3-6h-8z', '#CF1F57', 1.8) + O('M-7-6C-12 4-9 10-7 14H7C9 10 12 4 7-6z', '#FFE9A0', 1.8) + F('M0 11c-5-5 0-11 0-11s5 6 0 11z', '#FF8B2E') + O('M-10 14h20l2 9h-24z', '#CF1F57', 1.8));
const moon = (x, y, r = 13) => C(x, y, r * 2.2, '#FFF3C0', 0).replace('/>', ' opacity=".14"/>') + C(x, y, r, '#FFF3C0', 0) + C(x + r * .4, y - r * .2, r * .22, '#EADCA0', 0) + C(x - r * .3, y + r * .4, r * .16, '#EADCA0', 0);
const stars = (n, w, h) => many(n, i => `<circle cx="${(i * 137 + 23) % w}" cy="${(i * i * 17 + i * 11) % h - 24}" r="${i % 3 ? .8 : 1.300}" fill="#fff" opacity=".85"/>`);
const crow = (x, y, s = .8) => G(x, y, s, F('M-14 4C-10-8 6-10 10-2L18 0 10 3C8 11-6 12-12 7L-24 10z', '#2a2630') + `<circle cx="7" cy="-1.500" r="1.400" fill="#fff"/>` + Ln('M-3 9v4M2 9v4', '#2a2630', 1.5));
// Night falls: a blue wash over the drawing, then the lights that are still on.
const dusk = (h, lights, sky = '') => night ? `<rect x="-2" y="-32" width="364" height="${h + 34}" fill="#8C93E6" class="mul"/><rect x="-2" y="-32" width="364" height="${h + 34}" fill="#10144A" opacity=".1"/>${sky}${lights.map(l => `<g class="glow"><circle cx="${l[0]}" cy="${l[1]}" r="${l[2]}" fill="url(#gl)" class="scr"/></g>`).join('')}` : '';

let win = []; // lit windows, drawn again on top of the night wash
const house = (x, w, y, c, o = {}) => {
  const n = Math.max(1, Math.floor((w - 6) / 17)), rowsN = Math.floor((136 - y) / 24), gap = (w - n * 11) / (n + 1);
  return O(`M${x} 142V${y}h${w}V142z`, c, 2) + F(`M${x + w - 6} ${y + 1}h5V141h-5z`, '#000', .12) + (o.tank ? O(`M${x + 5} ${y}v-11h14v11z`, '#39364a', 1.7) + Ln(`M${x + 5} ${y - 6}h14`, '#66637a', 1.5) : '') +
    many(rowsN, r => many(n, i => { const lit = night && (r * 3 + i * 5 + (o.k || 0)) % 4 === 0, wx = x + gap + i * (11 + gap), wy = y + 7 + r * 24; if ((r + i * 2 + (o.k || 0)) % 3 && wy < 84 && (wx < 100 || wx > 200)) win.push(F(`M${wx + .8} ${wy + .8}h3.900v8.400h-3.900zM${wx + 6.300} ${wy + .8}h3.900v8.400h-3.900z`, '#FFE27A')); return O(`M${wx} ${wy}h11v12h-11z`, night ? (lit ? '#FFF27A' : '#56608F') : (r + i) % 3 ? '#BFF0F7' : '#FFF0B8', 1.4) + Ln(`M${wx + 5.5} ${wy}v12`, I, 1) + ((r + i + (o.k || 0)) % 4 === 1 ? O(`M${wx - 3} ${wy + 10}h17v6h-17z`, o.b || '#fff', 1.3) + Ln(`M${wx + 1} ${wy + 10}v6M${wx + 5.5} ${wy + 10}v6M${wx + 10} ${wy + 10}v6`, I, .8) : ''); }));
};
const wheel = (x, y, r) => `<g transform="translate(${x} ${y})">${C(0, 0, r, 'none', 4.4)}${C(0, 0, r - 2.6, 'none', 1)}<g class="wheel">${many(8, i => `<path transform="rotate(${i * 45})" d="M0 0V${-r + 2}" stroke="#777" stroke-width="1.100"/>`)}</g>${C(0, 0, 3, '#FFC928', 1.5)}</g>`;
const rickshaw = () => `<g class="ride">` +
  G(4, -47, .5, P.ammu('', { look: 1.3, mouth: 'smile' })) + G(21, -39, .4, P.babu()) +
  O('M-27-18C-38-48-27-78 4-81L33-77C31-73 29-69 28-65 10-68-9-58-10-18z', '#CF1F57') + Ln('M-22-22C-31-48-20-72 6-76L30-73', '#FFC928', 2.6) + G(-17, -50, 1, alpona(9.500)) + G(-4, -69, 1, alpona(6)) + G(-20, -29, 1, alpona(5)) + many(6, i => C([-9.500, -9, -5.500, 1, 10, 20][i], [-24, -36, -48, -57, -63, -66][i], 2.600, ['#FFC928', '#17A2B0', '#fff'][i % 3], 1)) +
  O('M-28-20H34L30-5H-22z', '#17A2B0') + O('M-23-17H29L27-8H-19z', '#FFC928', 1.4) + G(3, -12.500, 1, alpona(5, '#CF1F57', '#fff')) + G(-12, -12.500, 1, petals(6, 4, 1.6, '#0E7A45')) + G(18, -12.500, 1, petals(6, 4, 1.6, '#0E7A45')) + Ln('M-28-20H34', '#8A3FB5', 3.2) +
  Ln('M30-6L58-4 74-38M58-4L50-28M44-29h13M74-38L82 4M74-38l-8-5', I, 5) + Ln('M30-6L58-4 74-38M58-4L50-28M74-38L82 4', '#0E7A45', 2.4) + wheel(0, 2, 18) + wheel(82, 4, 16) + C(58, -3, 4, '#999', 1.4) +
  O('M43-52C41-40 42-34 44-27L60-26C62-36 63-46 61-55z', '#FFF3D8', 1.9) + O('M43-31L61-30C68-24 67-16 62-10L54-13 53-19 42-22z', '#3148C8', 1.9) + `<path d="M43-31L61-30C68-24 67-16 62-10L54-13 53-19 42-22z" fill="url(#chk)"/>` + Ln('M59-12L57 3h6', I, 5.5) + Ln('M59-12L57 3h5', SK[2][0], 3) + Ln('M57-49L66-41 70-43', I, 6.5) + Ln('M57-49L66-41 70-43', SK[2][0], 3.8) +
  G(55, -68, .5, head({ s: 2, mouth: 'smile', look: 1.5 }) + shortHair) + O('M44-55C50-50 58-50 63-55L61-49C56-46 49-47 45-50z', '#E23B3B', 1.6) + `</g>`;
const bus = () => O('M0 0H92C97 0 99 4 99 9V52H0z', '#E23B3B') + F('M2 22H98v7H2z', '#fff') + O('M5 6H89V18H5z', '#BFF0F7', 1.6) + Ln('M22 6v12M39 6v12M56 6v12M73 6v12', I, 1.6) + O('M5 32H66V43H5z', '#BFF0F7', 1.6) + Ln('M20 32v11M35 32v11M50 32v11', I, 1.6) + O('M73 31H95V44H73z', '#BFF0F7', 1.6) + [13, 30, 47, 64, 80].map((x, i) => C(x, 14, 3.600, SK[i % 4][0], 1.1) + F(`M${x - 3.6} 13a3.600 3.600 0 0 1 7.200 0z`, I)).join('') + T(48, 28.400, 7.500, 'মিরপুর ১০', '#CF1F57') + wheel(20, 53, 8) + wheel(78, 53, 8);
const cng = () => O('M0 32C0 10 6 0 20 0H40C50 2 56 18 60 32V42H0z', '#17A65A') + O('M8 6H38L41 20H6z', '#D6F5E2', 1.5) + Ln('M20 6v14M29 6v14M6 26h36', I, 1.3) + O('M42 6C49 10 52 18 54 26H44z', '#BFF0F7', 1.6) + F('M2 32h56v4H2z', '#FFC928') + wheel(12, 43, 7) + wheel(48, 43, 7);
// Two people on the pavement: one under an umbrella, one with a basket of tomatoes on the head.
const chhata = (x, y) => G(x, y, .95, Ln('M-3 0v3M3 0v3', I, 2.4) + O('M-4.500-20h9l4.500 21h-18z', '#8A3FB5', 1.6) + F('M-4-14L6-3 7.500 0-5-10z', '#FFC928') + C(0, -25, 5, SK[1][0], 1.5) + F('M-5-25a5 5 0 0 1 10 0Q0-29-5-25z', I) + Ln('M7-12V-38M3-17l4 4', I, 1.6) + O('M-9-34Q7-54 23-34 18-37 15-34 11-37 7-34 3-37-1-34-5-37-9-34z', '#FF5C8A', 1.6));
const jhaka = (x, y) => G(x, y, .95, Ln('M-3 0v3M3 0v3', I, 2.4) + O('M-6-11h12l1 12h-14z', '#17A2B0', 1.6) + O('M-6-21h12v11h-12z', '#fff', 1.6) + C(0, -26, 5, SK[2][0], 1.5) + F('M-5-26a5 5 0 0 1 10 0Q0-29-5-26z', I) + Ln('M6-19L10-26 8-32', I, 3.6) + Ln('M6-19L10-26 8-32', SK[2][0], 1.8) + many(3, i => C(-6 + i * 6, -38, 3.6, '#F0432F', 1.3)) + O('M-12-37h24l-4 7h-16z', '#E0A565', 1.6));
const pot = (x, y, c, f) => O(`M${x - 9} ${y}h18l-3 14h-12z`, c, 1.8) + many(5, i => Ln(`M${x} ${y}Q${x - 10 + i * 5} ${y - 9} ${x - 12 + i * 6} ${y - 16 - (i % 2) * 5}`, '#2f9150', 2.6)) + many(4, i => C(x - 10 + i * 7, y - 16 - (i % 2) * 5, 3.6, f, 1));

// A far-away house: flat colour, a few pale windows. Kept quiet so the people stand out.
const far = (x, w, y, c) => F(`M${x} 142V${y}h${w}V142z`, c) + many(Math.floor((138 - y) / 22), r => many(Math.floor((w - 8) / 18), i => {
  const lit = night && (r * 2 + i + w) % 3 === 0;
  if (lit) win.push(F(`M${x + 9 + i * 18} ${y + 9 + r * 22}h9v10h-9z`, '#FFE27A'));
  return F(`M${x + 9 + i * 18} ${y + 9 + r * 22}h9v10h-9z`, night ? '#5A66A0' : '#fff', night ? 1 : .6);
}));
const lights = () => win.join('');

const SCENE = {
  street: () => (win = [], F('M0-30H360V180H0z', night ? '#3F55A8' : '#8FD9F2')) + (night ? '' : C(232, 55, 11, '#FFC928', 0)) + F('M250 52q8-12 20-5 8-8 16 2 10 0 8 8h-46q-6-3 2-5z', '#fff', .8) +
    far(-6, 58, 84, '#FFC988') + far(52, 44, 98, '#F7AFC6') + far(96, 62, 76, '#A9DCCB') + far(158, 44, 94, '#CDBBEF') + far(202, 60, 82, '#FFE09A') + far(262, 44, 98, '#FFB9A3') + far(306, 60, 78, '#AFCFF5') + lights() + (win = [], '') +
    Ln('M-4 62Q180 88 364 58', I, 1.2) + crow(300, 62) +
    F('M0 140H360V180H0z', '#7C8196') + F('M0 138H360v5H0z', '#E3DDCC') + Ln('M10 166H350', '#fff', 2).replace('/>', ' stroke-dasharray="16 22" opacity=".7"/>') + chhata(212, 142) + G(250, 100, .95, bus()) + G(68, 160, 1.02, rickshaw()) +
    dusk(180, [[152, 148, 18], [343, 142, 20]], stars(16, 360, 56) + moon(232, 55, 11)),
  eid: () => F('M0-30H360V180H0z', night ? '#4A62B8' : '#A5EADF') + F('M20 142V92q16-20 32 0V142zM64 142V80Q100 34 136 80V142zM148 142V92q16-20 32 0V142z', '#4CC4AC') + Ln('M36 82V72M100 57V44M164 82V72', '#FFC928', 3) + F('M88 142V108q12-15 24 0V142z', '#2a9a84') +
    F('M0 140H360V180H0z', '#7CCF80') + G(226, 98, .74, P.abbu(arm(-30, 46, -44, 62, -58, 60, '#fff', SK[1][0]), {}).replace('#17A2B0', '#fff').replace('#E8FBFB', '#FFC928').replace('#118895', '#f3eee2') + tupi()) + G(158, 114, .66, P.babu(arm(24, 46, 34, 60, 46, 44, '#7BE0C0', SK[0][0]), { eid: 1 }), 'b2') + G(190, 137, .5, note) + G(310, 102, .74, P.dadi(arm(-26, 46, -34, 66, -10, 74, '#fff', SK[3][0], { bangle: '#FFC928' })), 'b2') +
    O('M284 150H322C321 164 312 168 303 168S285 164 284 150z', '#3148C8', 2) + E(303, 150, 19, 4.5, '#FFF3D8', 1.8) + dusk(180, [[100, 124, 30]], stars(20, 360, 56) + '<path d="M206 12a14 14 0 1 0 9 22 11 11 0 1 1-9-22z" fill="#FFF3C0"/>'),
  roof: () => F('M0-30H360V180H0z', '#FFB97A') + F('M0-30H360V60Q180 96 0 60z', '#FF9AA8') + (night ? '' : C(300, 58, 20, '#FFE27A', 0)) + F('M0 112V84h24V70h30v22h22V64h26v30h30V78h34v20h26V72h30v24h28V82h32v16h26V68h34v30h18v60H0z', '#C76B94', .75) +
    O('M296 128V84C296 76 346 76 346 84V128z', '#39364a') + Ln('M298 95h46M298 108h46', '#66637a', 2.4) + Ln('M300 128v10M342 128v10', I, 4) + F('M0 134H360V180H0z', '#E8A15C') + O('M-4 126H364V142H-4z', '#FFE0AE') + Ln('M20 127v14M60 127v14M100 127v14M140 127v14M180 127v14M220 127v14M260 127v14M300 127v14M340 127v14', '#c98d4b', 1.7) +
    Ln('M14 50V140M282 46V140', I, 5) + Ln('M14 50V140M282 46V140', '#B9743C', 2.4) + Ln('M14 54Q148 76 282 50', I, 1.6) +
    G(46, 60, 1, O('M-18 0L18 3 16 56C6 50-6 62-18 54z', '#CF1F57') + `<path d="M-18 0L18 3 16 56C6 50-6 62-18 54z" fill="url(#buti)"/>` + Ln('M-18 49C-6 57 6 45 16 51', '#FFC928', 3.4), 'sway') + G(96, 65, 1, O('M-14 0H14L22 12 14 17 12 13 13 40H-13L-12 13-14 17-22 12z', '#fff') + `<path d="M-13 13H13V40H-13z" fill="url(#str)"/>` + O('M-6 0Q0 8 6 0', '', 1.6), 'sway') + G(140, 66, 1, O('M-15 0H15V46H-15z', '#3148C8') + `<path d="M-15 0H15V46H-15z" fill="url(#chk)"/>`, 'sway') + G(178, 64, 1, O('M-11 1H11V34H-11z', '#E23B3B') + `<path d="M-11 1H11V34H-11z" fill="url(#chk)"/>`, 'sway') +
    [32, 60, 86, 107, 128, 152, 170, 187].map(x => O(`M${x - 1.8} ${57 + 9 * Math.sin((x - 14) / 268 * 3.14) - 4}h3.600v9h-3.600z`, '#FFC928', 1)).join('') + G(238, 92, .8, P.ammu(arm(-28, 46, -44, 38, -36, 4, '#0E9E62', SK[0][0], { bangle: '#FFC928' }) + arm(28, 46, 42, 60, 30, 76, '#0E9E62', SK[0][0], { bangle: '#FFC928' }), { look: -1.300, mouth: 'smile' })) +
    pot(26, 156, '#17A2B0', '#CF1F57') + pot(62, 158, '#CF1F57', '#FFC928') + pot(330, 156, '#8A3FB5', '#FF8B2E') + O('M196 154h40l-5 20h-30z', '#17A2B0', 2) + O('M198 154q8-13 18-4 12-9 18 4z', '#F27BA5', 1.8) + Ln('M196 32L186 44 196 56 206 44zM196 32V56M186 44H206', I, 1) .replace('fill="none"', 'fill="#FFC928"') + Ln('M196 56Q204 70 196 78', I, 1.2) + dusk(180, [[214, 146, 46]], stars(30, 360, 60) + moon(320, 28)) + (night ? harik(214, 142, .9) : ''),
  bazar: () => F('M0 0H360V170H0z', '#C9F3DF') + F('M0 140H360V170H0z', '#D8C9AC') + F('M150 34H352V134H150z', '#FFF0D0') +
    Ln('M150 34V134M352 34V134', I, 7) + Ln('M150 34V134M352 34V134', '#C0783A', 3.5) + G(262, 78, .92, P.seller(arm(28, 44, 44, 64, 30, 78, '#FFF3D8', SK[2][0])), 'b2') +
    many(5, i => O(`M${142 + i * 43.4} 6h43.4l1 24c0 15-45 15-45 0z`, ['#CF1F57', '#FFF6DE'][i % 2])) + O('M134 128H366V170H134z', '#D8914A') + heap(180, 116, 'tomato', pile) + heap(318, 118, 'komla', pile) +
    G(68, 72, 1, P.abbu(arm(32, 46, 50, 62, 64, 42, '#17A2B0', SK[1][0]))) + G(137, 101, .85, V.begun) + O('M8 118C2 100 8 90 14 86 18 98 20 108 18 118M26 117C24 96 34 86 42 84 42 98 38 108 34 117', '#4CB04A', 2) + O('M2 122C22 116 42 116 60 121L66 172H-4z', '#FFC928') + Ln('M0 134H63', '#CF1F57', 4.5) + Ln('M14 121C14 98 46 98 46 120', I, 6) + Ln('M14 121C14 98 46 98 46 120', '#fff', 3) +
    dusk(170, [[214, 66, 70]], '') + (night ? harik(214, 60, .8) : ''),
  help: () => F('M0 0H360V170H0z', '#B5EBE8') + G(-14, 0, 1, O('M16 48H116V56H16z', '#C0783A') + ['#E23B3B', '#FFC928', '#4CB04A'].map((c, i) => O(`M${26 + i * 30} 22h22v26h-22z`, c, 2) + O(`M${24 + i * 30} 15h26v8h-26z`, '#fff', 2)).join('')) +
    O('M288 18H350V84H288z', '#E2F6FF') + Ln('M319 18V84M288 51H350', I, 3) + G(158, 78, 1, P.rahima(arm(28, 44, 52, 58, 64, 38, '#FF8B2E', SK[0][0], { bangle: '#0E7A45' }))) + Ln('M224 112L234 62', I, 6.5) + Ln('M224 112L234 62', '#E0A565', 3.4) + O('M-6 142H366V172H-6z', '#CF1F57') + O('M184 134H268V143H184z', '#4a4a5a', 2) + F('M204 134q5-13 10 0zM220 134q5-15 10 0zM236 134q5-13 10 0z', '#2f9bff') +
    O('M190 98H262C264 122 254 130 226 130S188 122 190 98z', '#C5CCD8') + F('M196 104q0 14 8 19', '#fff', .7) + E(226, 98, 37, 7.5, '#FFB51F') + Ln('M190 106h-9M262 106h9', I, 5) + steam(247, 86, 1) + dusk(170, [[226, 136, 50], [118, 112, 44]], '') + (night ? candle(118, 122, .8) : ''),
  bill: () => F('M0 0H360V170H0z', '#FFD8BF') + O('M12 34H84V152H12z', '#4D8FD6') + Ln('M48 34V152', I, 2.2) + C(42, 94, 2.6, '#FFC928', 1.5) + O('M234 26H270V74H234z', '#E6E9EE') + O('M240 32H264V46H240z', '#D7FBE2', 1.7) + C(252, 59, 7, '#fff', 1.7) + Ln('M252 59l4-4', '#CF1F57', 2.2) + Ln('M252 26V0', I, 3) +
    F('M0 152H360V170H0z', '#C97B5A') + O('M96 112C96 92 118 90 124 98H236C244 90 264 92 264 112V172H96z', '#17A2B0') +
    G(180, 74, 1, P.ammu(arm(-28, 46, -42, 70, -30, 62, '#0E9E62', SK[0][0], { bangle: '#FFC928' }) + O('M-50 26L-15 20-7 66-14 63-19 69-26 65-32 71-41 67z', '#fff', 2.1) + F('M-47 30l30-5 1 6-30 5z', '#CF1F57') + Ln('M-41 43l20-3M-40 50l12-2', '#a59a8c', 2.3) + Ln('M-31 60L-18 56', '#CF1F57', 3.2) + arm(28, 46, 48, 58, 31, 19, '#0E9E62', SK[0][0], { bangle: '#FFC928' }), { mouth: 'worry', mood: 'worry', look: -1.3 })) +
    G(308, 134, .95, O('M-22 26C-26 4-14-4 0-4S26 4 22 26z', '#FF8B2E') + O('M-14-6L-15-22-5-14H5L15-22 14-6C14 6-14 6-14-6z', '#FF8B2E') + F('M-7 0Q0-6 7 0 4 5 0 5T-7 0z', '#fff') + `<g class="eyes">${C(-6, -7, 2.3, I, 0)}${C(6, -7, 2.3, I, 0)}</g>` + F('M-1.5-1.5h3L0 .5z', '#CF1F57') + Ln('M-17-3l-9-2M-17 0l-9 1M17-3l9-2M17 0l9 1M-4-19v5M0-20v6M4-19v5', I, 1.3), 'b2') + dusk(170, [[116, 114, 74]], '') + (night ? candle(116, 124, 1.1) : ''),
  date: () => F('M0 0H360V170H0z', '#FFC0D7') + Ln('M0 8Q180 46 360 8', I, 1.6) + many(6, i => O(`M${22 + i * 60} ${12 + 17 * Math.sin((i + .5) / 6 * 3.14)}h20l-10 19z`, ['#E23B3B', '#FFC928', '#17A2B0'][i % 3], 1.6)) +
    `<g class="sway up">${[[60, 76, '#E23B3B'], [34, 58, '#3148C8']].map(b => Ln(`M${b[0]} ${b[1] + 20}Q${b[0] + 6} 110 52 150`, I, 1.5) + E(b[0], b[1], 15, 19, b[2]) + Ln(`M${b[0] - 6} ${b[1] - 8}q2-5 6-6`, '#fff', 2.8)).join('')}</g>` + G(134, 92, .86, P.babu(arm(-23, 46, -40, 38, -36, 12, '#FFC928', SK[0][0]) + arm(23, 46, 42, 38, 38, 12, '#FFC928', SK[0][0]), { hat: 1 })) + G(232, 82, .96, P.dadi(arm(-26, 46, -40, 64, -18, 74, '#fff', SK[3][0], { bangle: '#FFC928' })), 'b2') + G(316, 90, .82, P.abbu(arm(-30, 48, -36, 70, -7, 60, '#17A2B0', SK[1][0]) + arm(30, 48, 36, 70, 7, 60, '#17A2B0', SK[1][0]))) +
    O('M-6 146H366V172H-6z', '#8A3FB5') + O('M148 122H218V147H148z', '#FFF3D8') + O('M148 122C148 111 218 111 218 122V130C212 138 206 126 200 133S188 138 182 131 170 138 165 131 152 138 148 130z', '#E0245E') + [168, 183, 198].map((x, i) => Ln(`M${x} 115V101`, I, 5.4) + Ln(`M${x} 115V101`, ['#17A2B0', '#FFC928', '#4CB04A'][i], 2.8) + O(`M${x} 98c-5-4 0-11 0-11s5 7 0 11z`, '#FFC928', 1.5)).join('') + dusk(170, [[183, 96, 80]], ''),
  dhar: () => F('M0 0H360V170H0z', '#FFC7A6') + F('M96 30H264V170H96z', '#FFE6A3') + Ln('M99 32V170M261 32V170', I, 7) + Ln('M99 32V170M261 32V170', '#C0783A', 3.5) + O('M80 8H280L270 32H90z', '#17A2B0') + O('M136 9h88v20h-88z', '#CF1F57', 2) + T(180, 24, 14, 'চায়ের আড্ডা') +
    G(124, 88, .97, P.bhai(arm(28, 46, 40, 64, 42, 42, '#0E7A45', SK[0][0]))) + G(238, 88, .97, P.bondhu(arm(-28, 46, -40, 64, -42, 44, '#FF7A3D', SK[1][0])), 'b2') + G(180, 120, .95, note, '', -4) + O('M-6 148H366V172H-6z', '#9A4F24') + cha(30) + cha(332) + dusk(170, [[180, 58, 74]], '') + (night ? harik(180, 56, .85) : '')
};
const BOX = { street: '0 -26 360 206', roof: '0 -26 360 206', eid: '0 -26 360 206', bazar: '0 0 360 150', help: '112 14 164 134', bill: '100 14 164 134', date: '102 20 164 134', dhar: '98 6 172 140' };

const parse = s => document.importNode(new DOMParser().parseFromString(s, 'text/html').querySelector('svg'), true);
const made = {};
// A fresh copy of one picture. Drawn once for day and once for night, then reused.
function picture(name, box, dark) {
  if (!SCENE[name]) name = 'street';
  if (!document.querySelector('svg.defs')) document.body.append(parse(`<svg class="defs" width="0" height="0" aria-hidden="true">${DEFS}</svg>`));
  const key = name + (box || '') + !!dark;
  night = !!dark;
  if (!made[key]) made[key] = parse(`<svg class="art" viewBox="${box || BOX[name]}" aria-hidden="true" preserveAspectRatio="xMidYMid slice">${SCENE[name]()}</svg>`);
  return made[key].cloneNode(true);
}
window.Art = { picture, names: Object.keys(SCENE) };
})();
