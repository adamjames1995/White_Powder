// Rider avatars: an SVG skier/snowboarder built from choices + any number of accessories, with a (gently roasting) persona.
// Drawn as separate layers so the builder can show them as a rotatable, animated 3D rig.
// Stored as a compact string that rides along with squad updates (see encodeAv).

export const AV = {
  ride: [['ski', 'Skier'], ['board', 'Snowboarder']],
  skin: ['#f6d3b3', '#e8b48f', '#c98e66', '#a06a45', '#6e4529', '#f2c7a0'],
  helmStyle: ['Classic', 'Half-shell', 'Full-face', 'Beanie', 'Viking', 'Cowboy hat', 'Retro stripe', 'Shark', 'Trapper hat', 'Bucket hat', 'Earflap knit', 'Headband'],
  color: ['#f5f5f2', '#1d1d1f', '#e63946', '#2a9df4', '#ffd23f', '#7b2ff7', '#22c55e', '#ff7ab6', '#ff8c00', '#00b4d8', '#3d405b', '#e9c46a'],
  eyewear: ['Goggles', 'Big frameless', 'Sunglasses', 'Goggles up', 'Nothing', 'Shield visor', 'Round shades'],
  lens: [['#ffb703', '#fb5607', 'Gold'], ['#4cc9f0', '#3a0ca3', 'Blue mirror'], ['#ff8fab', '#b5179e', 'Rose'], ['#80ffdb', '#2b9348', 'Emerald'], ['#e0e0e0', '#3c3c3c', 'Smoke'], ['#ffe066', '#f72585', 'Sunset']],
  jacketStyle: ['Shell', 'Puffy', 'One-piece', 'Retro 80s', 'Flannel', 'Hoodie', 'Vest', 'Anorak', 'Color-block', 'Denim', 'Track jacket', 'Tuxedo', 'Hawaiian shirt', 'Fur coat'],
  pantsStyle: ['Regular', 'Bibs', 'Baggy', 'Jorts over pants', 'Jeans', 'Cargo', 'Stirrup stretch', 'Kilt'],
  build: ['Twig', 'Athletic', 'Average', 'Dad bod', 'Après champion', 'Snack-powered'],
  gnar: ['Bunny hill royalty', 'Greens & dreams', 'Blue square, full send', 'Black diamond (allegedly)', 'Double black, zero chill'],
  title: ['Certified Jerry', 'Après All Day', 'Gaper Day Legend', 'Park Rat', 'Lift-Line Philosopher', 'Après Professional', 'Pizza Enthusiast (formerly French Fries)', 'Self-Proclaimed Ripper',
    'Yard Sale Champion', 'Goggle-Tan Supermodel', 'Chairlift Snack Dealer', 'First Chair, Last Call', 'Powder Day "Sick" Day', 'Tree-Well Avoider', 'Groomer Zoomer', 'Bunny Hill Royalty', 'Send-It Specialist'],
  move: ['The Yard Sale', 'Accidental 180', 'Backseat Driver', 'Pole Plant & Pray', 'Falling Leaf Forever', 'Sit-Down Skid Stop', 'Hockey-Stop Spray Attack', 'The Lift-Line Shuffle',
    'Sideways Down Everything', 'Confident Wrong Turn', 'Unplanned Butter', 'Chairlift Dismount Faceplant'],
};
// Add-ons: any number at once.
export const ACC = [
  ['beard', 'Beard'], ['stache', 'Stache'], ['cheeks', 'Rosy cheeks'], ['mohawk', 'Helmet mohawk'], ['pompom', 'Pom-pom'], ['ears', 'Bear ears'], ['antlers', 'Antlers'],
  ['gopro', 'GoPro'], ['gaiter', 'Neck gaiter'], ['scarf', 'Scarf'], ['lei', 'Flower lei'], ['lanyard', 'Lift pass'], ['backpack', 'Backpack'], ['cape', 'Cape'],
  ['tutu', 'Tutu'], ['fanny', 'Fanny pack'], ['parrot', 'Shoulder parrot'], ['selfie', 'Selfie stick'], ['stickers', 'Sticker-bombed gear'],
  ['unicorn', 'Unicorn horn'], ['crown', 'Crown'], ['halo', 'Halo'], ['devil', 'Devil horns'], ['headlamp', 'Headlamp'], ['earmuffs', 'Earmuffs'], ['headphones', 'Headphones'],
  ['freckles', 'Freckles'], ['zinc', 'Zinc nose'], ['tongue', 'Tongue out'], ['bandana', 'Bandana'], ['chain', 'Gold chain'], ['medal', 'Gold medal'], ['bib', 'Race bib'],
  ['coffee', 'Coffee'], ['beer', 'Après beer'], ['pizza', 'Pizza slice'], ['snowball', 'Snowball'], ['shovel', 'Avy shovel'], ['tail', 'Fox tail'], ['penguin', 'Penguin buddy'], ['dog', 'Pup buddy'],
];
// Holiday props: featured (and only offered) around each holiday; once equipped they stay until removed.
export const HOLIDAY_ACC = [
  ['partyhat', 'Party hat'], ['nyglasses', 'New Year glasses'], ['sparkler', 'Sparkler'], ['groundhog', 'Groundhog buddy'], ['heartglasses', 'Heart glasses'], ['wings', 'Cupid wings'],
  ['beads', 'Mardi Gras beads'], ['leprechaun', 'Leprechaun hat'], ['shamrock', 'Shamrock face paint'], ['groucho', 'Disguise glasses'], ['bunnyears', 'Bunny ears'], ['basket', 'Egg basket'],
  ['unclesam', 'Stars & stripes hat'], ['flag', 'Stars & stripes bandana'], ['pumpkin', 'Pumpkin head'], ['witchhat', 'Witch hat'], ['pilgrim', 'Pilgrim hat'], ['drumstick', 'Turkey leg'],
  ['santa', 'Santa hat'], ['sweater', 'Ugly sweater'], ['lights', 'String lights'], ['balloon', 'Birthday balloon'],
  ['moosemug', 'Moose mug of eggnog'], ['squirrel', 'Squirrel stowaway'], ['saucer', 'Saucer sled'], ['elfhat', 'Elf hat'], ['elfsuit', 'Elf suit'], ['syrup', 'Maple syrup'],
  ['candycane', 'Candy cane'], ['santasuit', 'Santa suit'], ['santabeard', 'Santa beard'], ['cocoa', 'Hot cocoa'], ['conductor', 'Conductor hat'], ['ticket', 'Golden train ticket'], ['bell', 'Sleigh bell'],
];
export const HAT_PROPS = ['santa', 'pilgrim', 'leprechaun', 'unclesam', 'witchhat', 'partyhat', 'elfhat', 'conductor'];
const ACC_KEYS = new Set([...ACC, ...HOLIDAY_ACC].map((x) => x[0]));
export const accLabel = (k) => ([...ACC, ...HOLIDAY_ACC].find((x) => x[0] === k) || [k, k])[1];

// ---------- holiday calendar ----------
const easter = (y) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
  h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31);
  return new Date(y, mo - 1, ((h + l - 7 * m + 114) % 31) + 1); };
const nthDow = (y, mo, dow, n) => { const d = new Date(y, mo, 1); d.setDate(1 + ((dow - d.getDay() + 7) % 7) + (n - 1) * 7); return d; };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
/** Holidays active on `now` (with their props). bday = "MM-DD" for the rider's birthday. */
export function holidaysOn(now = new Date(), bday = '') {
  const y = now.getFullYear(), day = new Date(y, now.getMonth(), now.getDate());
  const H = [];
  const win = (key, name, emoji, start, end, props) => { if (day >= start && day <= end) H.push({ key, name, emoji, props, year: start.getFullYear() }); };
  const D = (yy, m, d) => new Date(yy, m - 1, d);
  win('newyear', `Happy New Year ${y + (now.getMonth() === 11 ? 1 : 0)}`, '🎆', now.getMonth() === 11 ? D(y, 12, 30) : D(y - 1, 12, 30), now.getMonth() === 11 ? D(y + 1, 1, 2) : D(y, 1, 2), ['partyhat', 'nyglasses', 'sparkler']);
  win('groundhog', 'Groundhog Day', '🦫', D(y, 2, 1), D(y, 2, 3), ['groundhog']);
  win('valentine', "Valentine's Day", '💘', D(y, 2, 10), D(y, 2, 15), ['heartglasses', 'wings']);
  const e = easter(y);
  win('mardigras', 'Mardi Gras', '🎭', addD(e, -50), addD(e, -47), ['beads']);
  win('stpat', "St. Patrick's Day", '☘️', D(y, 3, 14), D(y, 3, 18), ['leprechaun', 'shamrock']);
  win('aprilfools', "April Fools' Day", '🤡', D(y, 4, 1), D(y, 4, 1), ['groucho']);
  win('easter', 'Easter', '🐣', addD(e, -6), addD(e, 1), ['bunnyears', 'basket']);
  win('july4', 'Fourth of July', '🎇', D(y, 7, 1), D(y, 7, 5), ['unclesam', 'flag', 'sparkler']);
  win('halloween', 'Halloween', '🎃', D(y, 10, 24), D(y, 11, 1), ['pumpkin', 'witchhat']);
  const tg = nthDow(y, 10, 4, 4);
  win('thanksgiving', 'Thanksgiving', '🦃', addD(tg, -4), addD(tg, 3), ['pilgrim', 'drumstick']);
  win('christmas', 'Christmas', '🎄', D(y, 12, 1), D(y, 12, 26), ['santa', 'sweater', 'lights', 'moosemug', 'squirrel', 'saucer', 'elfhat', 'elfsuit', 'syrup', 'candycane', 'santasuit', 'santabeard', 'cocoa', 'conductor', 'ticket', 'bell']);
  const m = /^(\d{2})-(\d{2})$/.exec(bday || '');
  if (m) { const b = D(y, +m[1], +m[2]); win('birthday', 'Happy birthday', '🎂', addD(b, -1), addD(b, 1), ['partyhat', 'balloon']); }
  return H;
}
const IDX = ['ride', 'skin', 'helmStyle', 'helmet', 'eyewear', 'lens', 'jacketStyle', 'jacket', 'accent', 'pantsStyle', 'pants', 'gloves', 'gnar', 'build', 'gear'];
const RANGE = { ride: AV.ride.length, skin: AV.skin.length, helmStyle: AV.helmStyle.length, helmet: AV.color.length, eyewear: AV.eyewear.length, lens: AV.lens.length,
  jacketStyle: AV.jacketStyle.length, jacket: AV.color.length, accent: AV.color.length, pantsStyle: AV.pantsStyle.length, pants: AV.color.length, gloves: AV.color.length, gnar: AV.gnar.length, build: AV.build.length, gear: AV.color.length };
const ci = (k, v) => { const n = RANGE[k]; return ((Math.trunc(Number(v) || 0) % n) + n) % n; };
export const cleanText = (s, n = 32) => String(s ?? '').replace(/[<>|\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

export const DEFAULT_AV = { ride: 0, skin: 0, helmStyle: 0, helmet: 2, eyewear: 0, lens: 0, jacketStyle: 0, jacket: 3, accent: 4, pantsStyle: 0, pants: 1, gloves: 1, gnar: 2, build: 2, acc: [], title: AV.title[0], move: AV.move[0] };

export function randomAvatar(rand = Math.random) {
  const a = {}; for (const k of IDX) a[k] = Math.floor(rand() * RANGE[k]);
  a.acc = ACC.map((x) => x[0]).filter(() => rand() < 0.07);
  a.title = AV.title[Math.floor(rand() * AV.title.length)];
  a.move = AV.move[Math.floor(rand() * AV.move.length)];
  return a;
}
export const normAv = (a) => {
  const o = { ...DEFAULT_AV, ...(a || {}) };
  if (o.gear == null) o.gear = o.helmet; // skis/board used to share the helmet color
  for (const k of IDX) o[k] = ci(k, o[k]);
  o.acc = [...new Set((o.acc || []).filter((k) => ACC_KEYS.has(k)))];
  o.title = cleanText(o.title) || DEFAULT_AV.title; o.move = cleanText(o.move) || DEFAULT_AV.move;
  return o;
};
// "2|0.1.2.3.4.5.6.7.8.9.10.11.2|beard,cape|Certified Jerry|The Yard Sale"
export const encodeAv = (a) => { const o = normAv(a); return ['2', IDX.map((k) => o[k]).join('.'), o.acc.join(','), o.title, o.move].join('|'); };
const V1_TITLES = ['Certified Jerry', 'Gaper Day Legend', 'Park Rat', 'Lift-Line Philosopher', 'Après Professional', 'Pizza Enthusiast (formerly French Fries)', 'Self-Proclaimed Ripper',
  'Yard Sale Champion', 'Goggle-Tan Supermodel', 'Chairlift Snack Dealer', 'First Chair, Last Call', 'Powder Day "Sick" Day', 'Tree-Well Avoider', 'Groomer Zoomer', 'Bunny Hill Royalty', 'Send-It Specialist'];
export function decodeAv(s) {
  s = String(s || '');
  if (s.startsWith('2|')) {
    const [, nums, acc, title, move] = s.split('|');
    const p = (nums || '').split('.');
    if (p.length < IDX.length - 2 || p.length > IDX.length || p.some((x) => !/^\d{1,2}$/.test(x))) return null;
    const a = {}; IDX.forEach((k, i) => { if (p[i] != null) a[k] = Number(p[i]); });
    return normAv({ ...a, acc: (acc || '').split(',').filter(Boolean), title, move });
  }
  // v1: ride.skin.helmet.lens.jacket.pants.extra.title.move.gnar
  const p = s.split('.');
  if (p.length !== 10 || p.some((x) => !/^\d{1,2}$/.test(x))) return null;
  const n = p.map(Number), ex = ['', 'beard', 'stache', 'mohawk', 'pompom', 'ears', 'gopro', ''][n[6] % 8];
  const OLD_HELM = ['#f5f5f2', '#1d1d1f', '#e63946', '#2a9df4', '#ffd23f', '#7b2ff7', '#22c55e', '#ff7ab6'];
  const OLD_JK = ['#e63946', '#2a9df4', '#ffd23f', '#22c55e', '#1d1d1f', '#ff7ab6', '#7b2ff7', '#ff8c00', '#00b4d8', '#f5f5f2'];
  const OLD_PT = ['#1d1d1f', '#3d405b', '#e9c46a', '#2a9d8f', '#f5f5f2', '#e63946', '#6d597a'];
  const toNew = (hex) => Math.max(0, AV.color.indexOf(hex));
  return normAv({ ride: n[0], skin: n[1], helmet: toNew(OLD_HELM[n[2] % 8]), lens: n[3], jacket: toNew(OLD_JK[n[4] % 10]), pants: toNew(OLD_PT[n[5] % 7]),
    acc: ex ? [ex] : [], pantsStyle: n[6] % 8 === 7 ? 3 : 0, title: V1_TITLES[n[7] % V1_TITLES.length], move: AV.move[n[8] % AV.move.length], gnar: n[9] });
}
export const avTitle = (a) => normAv(a).title;
export const avMove = (a) => normAv(a).move;
export const avGnar = (a) => AV.gnar[normAv(a).gnar];
export const avRide = (a) => AV.ride[normAv(a).ride][0];
export const avBuild = (a) => AV.build[normAv(a).build];
/** Body width factor for a build (puffy jackets add a little). */
/** Outfit colors after fixed-color styles (denim, jeans, one-piece). */
export const DENIM = '#3f6696';
export const jacketColor = (o) => (o.jacketStyle === 9 ? DENIM : AV.color[o.jacket]);
export const pantsColor = (o) => (o.pantsStyle === 4 ? '#3b5a85' : o.jacketStyle === 2 ? jacketColor(o) : AV.color[o.pants]);
export const buildF = (a) => [0.8, 0.94, 1.04, 1.2, 1.36, 1.52][normAv(a).build] + (normAv(a).jacketStyle === 1 ? 0.08 : 0);

const dk = (c, p = 72) => `color-mix(in srgb, ${c} ${p}%, #000)`;
let uid = 0;

/** The rider as named SVG fragments (all in the same 0 0 100 112 space) plus defs. */
export function avatarLayers(raw) {
  const a = normAv(raw), has = (k) => a.acc.includes(k), g = `av${++uid}`;
  const skin = AV.skin[a.skin], helm = AV.color[a.helmet], jk = jacketColor(a), ac = AV.color[a.accent], gc = AV.color[a.gear];
  const pt = pantsColor(a), gl = AV.color[a.gloves], [l1, l2] = AV.lens[a.lens];
  const board = a.ride === 1, hs = a.helmStyle, ew = a.eyewear, js = a.jacketStyle;
  let defs = `<defs><linearGradient id="${g}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l1}"/><stop offset="1" stop-color="${l2}"/></linearGradient>
    <pattern id="${g}pl" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${jk}"/><rect width="6" height="2" fill="${ac}" opacity=".55"/><rect width="2" height="6" fill="${ac}" opacity=".55"/><rect x="4" width=".6" height="6" fill="#000" opacity=".25"/></pattern>
    <pattern id="${g}st" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="${gc}"/><circle cx="3" cy="4" r="2.2" fill="#ff3d7f"/><rect x="7" y="7" width="5" height="4" rx="1" fill="#22c55e"/><path d="M2 11 l2 -3 l2 3z" fill="#ffd23f"/><circle cx="11" cy="2.5" r="1.6" fill="#4cc9f0"/></pattern>
    <pattern id="${g}hw" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${jk}"/><g fill="${ac}"><circle cx="3" cy="3" r="1.3"/><circle cx="4.6" cy="3.6" r="1.3"/><circle cx="3.6" cy="5" r="1.3"/><circle cx="2" cy="4.6" r="1.3"/></g><circle cx="3.3" cy="4" r=".7" fill="#ffd23f"/>
      <path d="M8 8 q3 -2 3 2 q-3 1 -3 -2z M7 10 q-2 2 1 2" fill="#2b9348" opacity=".85"/><circle cx="10" cy="2" r=".9" fill="#fff" opacity=".8"/></pattern>
    <pattern id="${g}tt" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${pt}"/><rect width="8" height="2.4" y="2.8" fill="${ac}" opacity=".6"/><rect width="2.4" height="8" x="2.8" fill="${ac}" opacity=".6"/><rect width="8" height=".5" y="6.5" fill="#fff" opacity=".5"/><rect width=".5" height="8" x="6.5" fill="#fff" opacity=".5"/></pattern></defs>`;
  const gear = has('stickers') ? `url(#${g}st)` : gc;

  // ---- behind the body
  let back = '';
  if (has('cape')) back += `<path d="M38 50 Q24 76 26 98 Q50 92 74 98 Q76 76 62 50 Z" fill="#c1121f" stroke="#7a0c14" stroke-width="1"/><path d="M32 70 Q50 66 68 70" stroke="#7a0c14" stroke-width=".6" fill="none" opacity=".6"/>`;
  if (js === 5 || js === 7) back += `<path d="M34 50 Q30 30 50 26 Q70 30 66 50 Z" fill="${dk(jk, 85)}"/>`;
  if (has('backpack')) back += `<rect x="31" y="50" width="38" height="30" rx="7" fill="${ac}" stroke="${dk(ac)}" stroke-width="1"/><rect x="34" y="55" width="5" height="18" rx="2" fill="${dk(ac, 80)}"/><rect x="61" y="55" width="5" height="18" rx="2" fill="${dk(ac, 80)}"/>`;
  if (has('saucer')) back = `<circle cx="50" cy="62" r="23" fill="#c1121f" stroke="#7a0c14" stroke-width="1"/><circle cx="50" cy="62" r="16" fill="none" stroke="#ef6461" stroke-width="1.4" opacity=".7"/>` + back;
  if (has('shovel')) back += `<path d="M58 64 L71 25" stroke="#8a8a8a" stroke-width="2.2" stroke-linecap="round"/><path d="M67.5 24 L74.5 26.4" stroke="#222" stroke-width="3" stroke-linecap="round"/><path d="M53 60 L63 63 L59 77 Q53 79 50 74 Z" fill="#e63946" stroke="#9d0208" stroke-width=".8"/>`;
  if (has('tail')) back += `<path d="M56 80 Q76 88 81 75 Q85 65 77 62 Q80 74 62 76 Z" fill="#e76f24" stroke="#a84a12" stroke-width=".8"/><path d="M77 62 Q85 65 81 75 Q80 68 77 62 Z" fill="#fff"/>`;

  // ---- skis / board, side view (flat drawing)
  const side = board
    ? `<rect x="20" y="99" width="60" height="6" rx="3" fill="${gear}" stroke="${dk(gc)}" stroke-width="1" transform="rotate(-4 50 102)"/>
       <rect x="36" y="97" width="11" height="4" rx="1.5" fill="#222" transform="rotate(-4 50 102)"/><rect x="53" y="96.2" width="11" height="4" rx="1.5" fill="#222" transform="rotate(-4 50 102)"/>`
    : `<path d="M24 106 L56 103" stroke="${gear}" stroke-width="3.2" stroke-linecap="round"/><path d="M44 103 L78 106" stroke="${gear}" stroke-width="3.2" stroke-linecap="round"/>
       <path d="M24 106 q-3 -0.5 -4 -3" stroke="${gc}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M78 106 q3 -0.5 4 -3" stroke="${gc}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  // ---- skis / board seen from above (laid flat in the 3D viewer), 0 0 100 40
  const top = board
    ? `<rect x="6" y="11" width="88" height="18" rx="9" fill="${gear}" stroke="${dk(gc)}" stroke-width="1.2"/><rect x="28" y="12.5" width="9" height="15" rx="2" fill="#222"/><rect x="63" y="12.5" width="9" height="15" rx="2" fill="#222"/>`
    : `<rect x="3" y="9" width="94" height="6" rx="3" fill="${gear}" stroke="${dk(gc)}" stroke-width="1"/><rect x="3" y="25" width="94" height="6" rx="3" fill="${gear}" stroke="${dk(gc)}" stroke-width="1"/>
       <rect x="44" y="8" width="12" height="8" rx="2" fill="#222"/><rect x="44" y="24" width="12" height="8" rx="2" fill="#222"/>`;

  // ---- legs
  const baggy = a.pantsStyle === 2;
  const lw = Math.max(0, (buildF(a) - 1) * 5);
  let legs = `<path d="M${(41 - lw).toFixed(1)} 80 L${((baggy ? 36 : 39) - lw * 0.6).toFixed(1)} 100 L47 100 L${49 + Math.min(lw, 1)} 82 Z M${(59 + lw).toFixed(1)} 80 L${((baggy ? 64 : 61) + lw * 0.6).toFixed(1)} 100 L53 100 L${51 - Math.min(lw, 1)} 82 Z" fill="${pt}" stroke="${dk(pt)}" stroke-width=".8"/>`;
  if (!board) legs += `<rect x="36" y="98" width="12" height="5" rx="2" fill="#222"/><rect x="52" y="98" width="12" height="5" rx="2" fill="#222"/>`;
  if (a.pantsStyle === 3) legs += `<path d="M40 80 L60 80 L61 89 L52 89 L50 85 L48 89 L39 89 Z" fill="#7aa7d6" stroke="#4f7cac" stroke-width=".8"/><path d="M40 88.5 l1 -1 M44 88.5 l1 -1 M56 88.5 l1 -1" stroke="#fff" stroke-width=".6"/>`;
  const ps = a.pantsStyle;
  if (ps === 4) legs += `<path d="M44.5 82 L43 98 M55.5 82 L57 98" stroke="#d9a441" stroke-width=".5" opacity=".9"/><rect x="38.5" y="95.5" width="9" height="3" rx="1" fill="#6d8fbf"/><rect x="52.5" y="95.5" width="9" height="3" rx="1" fill="#6d8fbf"/>`;
  if (ps === 5) legs += `<rect x="36.5" y="86" width="5.5" height="6.5" rx="1" fill="${dk(pt, 86)}" stroke="${dk(pt)}" stroke-width=".6"/><rect x="58" y="86" width="5.5" height="6.5" rx="1" fill="${dk(pt, 86)}" stroke="${dk(pt)}" stroke-width=".6"/><path d="M36.5 88 h5.5 M58 88 h5.5" stroke="${dk(pt)}" stroke-width=".5"/>`;
  if (ps === 6) legs += `<path d="M42 82 L41 98 M58 82 L59 98" stroke="#fff" stroke-width="1" opacity=".35" stroke-linecap="round"/><path d="M39 99.5 Q43 104 47 99.5 M53 99.5 Q57 104 61 99.5" stroke="${pt}" stroke-width="1.4" fill="none"/>`;
  if (ps === 7) legs += `<path d="M38.5 79 L61.5 79 L64 93 L36 93 Z" fill="url(#${g}tt)" stroke="${dk(pt)}" stroke-width=".8"/><path d="M41 80 L40 93 M45 80 L44.5 93 M50 80 L50 93 M55 80 L55.5 93 M59 80 L60 93" stroke="${dk(pt, 60)}" stroke-width=".4"/><rect x="46.5" y="82" width="7" height="6" rx="2" fill="#f1e3c6" stroke="#8d6e4a" stroke-width=".5"/>`;
  if (has('penguin')) legs += `<g transform="translate(12 91)"><ellipse cy="4" rx="5" ry="7" fill="#1d1d1f"/><ellipse cy="5" rx="3.4" ry="5.4" fill="#fff"/><circle cy="-4" r="4" fill="#1d1d1f"/><circle cx="-1.3" cy="-4.6" r=".9" fill="#fff"/><circle cx="1.3" cy="-4.6" r=".9" fill="#fff"/><circle cx="-1.3" cy="-4.5" r=".45" fill="#111"/><circle cx="1.3" cy="-4.5" r=".45" fill="#111"/><path d="M-1.1 -2.9 L1.1 -2.9 L0 -1.1 Z" fill="#ff8c00"/><path d="M-3.4 11 h2.6 M.8 11 h2.6" stroke="#ff8c00" stroke-width="1.4" stroke-linecap="round"/><path d="M-4 -6.6 Q0 -9 4 -6.6 L3.4 -5.6 Q0 -7.4 -3.4 -5.6 Z" fill="#c1121f"/></g>`;
  if (has('dog')) legs += `<g transform="translate(87 93)"><path d="M5 1 Q10 -3 9 -7" stroke="#b07a46" stroke-width="1.6" fill="none" stroke-linecap="round"/><ellipse cx="1" cy="3" rx="6.5" ry="4.4" fill="#c08552"/><rect x="-4" y="5" width="2" height="5.5" rx="1" fill="#b07a46"/><rect x="3" y="5" width="2" height="5.5" rx="1" fill="#b07a46"/><circle cx="-5" cy="-2.5" r="4.2" fill="#c08552"/><ellipse cx="-8.2" cy="-1" rx="2.6" ry="2" fill="#d9a77a"/><circle cx="-10" cy="-1.4" r=".9" fill="#111"/><circle cx="-5.6" cy="-3.6" r=".6" fill="#111"/><ellipse cx="-2.4" cy="-3" rx="1.6" ry="3.2" fill="#7a4b22" transform="rotate(18 -2.4 -3)"/><path d="M-7 1.4 q1 1 2.4 .6" stroke="#ff8fab" stroke-width="1"/></g>`;
  if (has('tutu')) legs += `<path d="M34 80 Q38 74 42 80 Q46 74 50 80 Q54 74 58 80 Q62 74 66 80 Q62 88 50 87 Q38 88 34 80 Z" fill="#ffafcc" stroke="#ff7ab6" stroke-width=".8" opacity=".95"/>`;

  // ---- torso
  const puffy = js === 1, F = buildF(a), W = 14 * F, Wb = 12 * Math.max(0.85, F), belly = Math.max(0, (F - 1.05) * 22);
  const sx = (v) => (50 + v).toFixed(1);
  const torso = `M${sx(-W)} 50 Q50 45 ${sx(W)} 50 Q${sx(W + belly)} 68 ${sx(Wb)} 82 L${sx(-Wb)} 82 Q${sx(-W - belly)} 68 ${sx(-W)} 50 Z`;
  defs = defs.replace('</defs>', `<clipPath id="${g}tc"><path d="${torso}"/></clipPath></defs>`);
  const clip = (inner) => `<g clip-path="url(#${g}tc)">${inner}</g>`;
  let body = `<path d="${torso}" fill="${js === 4 ? `url(#${g}pl)` : js === 12 ? `url(#${g}hw)` : jk}" stroke="${dk(jk)}" stroke-width="1"/>`;
  if (js === 0 || js === 5) body += `<path d="M50 49 L50 82" stroke="${dk(jk)}" stroke-width="1"/><rect x="37" y="72" width="26" height="3" fill="${dk(jk)}" opacity=".5"/>`;
  if (puffy) body += `<path d="M35 58 Q50 61 65 58 M35 66 Q50 69 65 66 M36 74 Q50 77 64 74" stroke="${dk(jk, 80)}" stroke-width="1.2" fill="none"/>`;
  if (js === 2) body += `<rect x="37" y="76" width="26" height="4" fill="${ac}"/><rect x="48" y="76" width="4" height="4" fill="#ddd"/>`;
  if (js === 3) body += `<path d="M37 62 L63 52 L63 62 L37 72 Z" fill="${ac}"/><path d="M37 72 L63 62 L63 66 L37 76 Z" fill="#00e5ff"/>`;
  if (js === 5) body += `<path d="M46 50 L45 60 M54 50 L55 60" stroke="#fff" stroke-width="1" stroke-linecap="round"/><rect x="41" y="66" width="18" height="7" rx="2" fill="${dk(jk, 85)}"/>`;
  if (js === 6) body += `<path d="M42 50 L42 82 M58 50 L58 82" stroke="${dk(jk)}" stroke-width=".8"/>`;
  if (js === 7) body += `<path d="M50 49 L50 60" stroke="${dk(jk)}" stroke-width="1.1"/><path d="M40 66 L60 66 L62 77 L38 77 Z" fill="${dk(jk, 88)}" stroke="${dk(jk)}" stroke-width=".8"/>`;
  if (js === 8) body += clip(`<rect x="20" y="44" width="60" height="16" fill="${ac}"/><rect x="20" y="60" width="60" height="2.6" fill="#fff" opacity=".9"/>`) + `<path d="M50 49 L50 82" stroke="${dk(jk)}" stroke-width="1"/>`;
  if (js === 9) body += `<path d="M50 50 L50 82" stroke="${dk(jk)}" stroke-width=".9"/><rect x="40" y="56" width="7.5" height="6" rx="1" fill="none" stroke="#d9a441" stroke-width=".6"/><rect x="52.5" y="56" width="7.5" height="6" rx="1" fill="none" stroke="#d9a441" stroke-width=".6"/>`
    + clip(`<rect x="20" y="78" width="60" height="4" fill="${dk(jk, 85)}"/>`) + `<path d="M39 48.5 Q50 57 61 48.5 L58.5 47 Q50 53 41.5 47 Z" fill="#f1e3c6"/>` + [56, 62, 68, 74].map((y) => `<circle cx="51.6" cy="${y}" r=".7" fill="#d9a441"/>`).join('');
  if (js === 10) body += clip(`<path d="M${sx(-W + 3)} 48 L${sx(-Wb + 3)} 84 M${sx(W - 3)} 48 L${sx(Wb - 3)} 84" stroke="${ac}" stroke-width="2.4"/><path d="M${sx(-W + 5)} 48 L${sx(-Wb + 5)} 84 M${sx(W - 5)} 48 L${sx(Wb - 5)} 84" stroke="#fff" stroke-width=".8"/>`) + `<path d="M50 49 L50 82" stroke="#ddd" stroke-width="1"/><path d="M43 49 Q50 52 57 49" stroke="${ac}" stroke-width="2.2" fill="none"/>`;
  if (js === 11) body += `<path d="M43.5 49 L50 68 L56.5 49 Z" fill="#fff"/><path d="M43.5 49 L48.5 64 L41.5 58 Z M56.5 49 L51.5 64 L58.5 58 Z" fill="${dk(jk, 70)}"/><path d="M45.6 49.6 L50 51.8 L45.6 54 Z M54.4 49.6 L50 51.8 L54.4 54 Z" fill="#111"/><circle cx="50" cy="51.8" r="1" fill="#111"/><circle cx="50" cy="58" r=".6" fill="#111"/><circle cx="50" cy="62" r=".6" fill="#111"/>`;
  if (js === 12) body += `<path d="M44 49 L50 57 L56 49 Z" fill="${skin}"/><path d="M44 49 L50 57 L47 49 M56 49 L50 57 L53 49" stroke="${dk(jk)}" stroke-width=".8" fill="none"/>` + [61, 67, 73, 79].map((y) => `<circle cx="50" cy="${y}" r=".7" fill="#fff"/>`).join('');
  if (js === 13) { const fl = `color-mix(in srgb, ${jk} 72%, #fff)`; body += clip(Array.from({ length: 22 }, (_, i) => `<path d="M${30 + (i % 11) * 4} ${56 + Math.floor(i / 11) * 12 + (i % 2) * 4} q1 2.5 0 4.6" stroke="${dk(jk, 80)}" stroke-width=".7" fill="none"/>`).join(''))
    + [36, 40, 44, 48, 52, 56, 60, 64].map((x, i) => `<circle cx="${x}" cy="${50 + (i % 2) * 1.6}" r="3.2" fill="${fl}"/>`).join('') + `<path d="M50 54 L50 82" stroke="${dk(jk)}" stroke-width=".8"/>`; }
  if (a.pantsStyle === 1) body += `<path d="M43 82 L43 58 L57 58 L57 82" fill="${pt}" stroke="${dk(pt)}" stroke-width=".8"/><path d="M43 58 L40 49 M57 58 L60 49" stroke="${pt}" stroke-width="2.4"/>`;
  if (has('backpack')) body += `<path d="M40 50 L40 74 M60 50 L60 74" stroke="${dk(ac)}" stroke-width="2.4"/>`;
  if (has('lanyard')) body += `<path d="M44 50 L50 64 L56 50" stroke="#2a9df4" stroke-width=".9" fill="none"/><rect x="46.5" y="63" width="7" height="9" rx="1" fill="#fff" stroke="#999" stroke-width=".5"/><rect x="47.5" y="64.5" width="5" height="2" fill="#e63946"/>`;
  if (has('fanny')) body += `<rect x="40" y="77" width="20" height="7" rx="3.5" fill="${ac}" stroke="${dk(ac)}" stroke-width=".8"/><path d="M42 80.5 L58 80.5" stroke="${dk(ac)}" stroke-width=".6"/>`;

  // ---- arms, gloves, poles
  const sleeve = has('santasuit') ? '#c1121f' : has('elfsuit') ? '#1f8a4c' : js === 6 ? ac : js === 12 ? `url(#${g}hw)` : jk, aw = (puffy ? 9 : 7) * Math.min(1.35, 0.85 + F * 0.2), sh = W - 1;
  let arms;
  if (board) {
    arms = `<path d="M${sx(-sh)} 55 Q${sx(-sh - 12)} 60 20 70" stroke="${sleeve}" stroke-width="${aw}" fill="none" stroke-linecap="round"/><path d="M${sx(sh)} 55 Q${sx(sh + 12)} 60 80 70" stroke="${sleeve}" stroke-width="${aw}" fill="none" stroke-linecap="round"/>
      <circle cx="20" cy="71" r="3.8" fill="${gl}" stroke="${dk(gl)}" stroke-width=".6"/><circle cx="80" cy="71" r="3.8" fill="${gl}" stroke="${dk(gl)}" stroke-width=".6"/>`;
  } else {
 const hx = Math.max(20, sh + 6);
    arms = `<path d="M${sx(-hx)} 64 L${sx(-hx - 8)} 101" stroke="#bbb" stroke-width="1.6" stroke-linecap="round"/><circle cx="${sx(-hx - 7.4)}" cy="98" r="2.4" fill="none" stroke="#999" stroke-width="1"/>
      ${has('selfie') ? '' : `<path d="M${sx(hx)} 64 L${sx(hx + 8)} 101" stroke="#bbb" stroke-width="1.6" stroke-linecap="round"/><circle cx="${sx(hx + 7.4)}" cy="98" r="2.4" fill="none" stroke="#999" stroke-width="1"/>`}
      <path d="M${sx(-sh)} 55 Q${sx(-sh - 8)} 60 ${sx(-Math.max(20, sh + 6))} 65" stroke="${sleeve}" stroke-width="${aw}" fill="none" stroke-linecap="round"/><path d="M${sx(sh)} 55 Q${sx(sh + 8)} 60 ${sx(Math.max(20, sh + 6))} 65" stroke="${sleeve}" stroke-width="${aw}" fill="none" stroke-linecap="round"/>
      <circle cx="${sx(-Math.max(20, sh + 6))}" cy="65" r="3.8" fill="${gl}" stroke="${dk(gl)}" stroke-width=".6"/><circle cx="${sx(Math.max(20, sh + 6))}" cy="65" r="3.8" fill="${gl}" stroke="${dk(gl)}" stroke-width=".6"/>`;
  }
  if (has('selfie')) { const [hx, hy] = board ? [80, 71] : [70, 65]; arms += `<path d="M${hx} ${hy} L${hx + 12} ${hy - 40}" stroke="#333" stroke-width="1.8" stroke-linecap="round"/><rect x="${hx + 8}" y="${hy - 48}" width="8" height="12" rx="1.5" fill="#111" transform="rotate(16 ${hx + 12} ${hy - 42})"/><circle cx="${hx + 12}" cy="${hy - 44}" r="1.4" fill="#4cc9f0"/>`; }

  // ---- head (face centred at 50,35)
  let head = '';
  const hatProp = HAT_PROPS.find(has);
  if (has('antlers')) head += `<path d="M38 22 L32 10 M35 16 L29 15 M34 13 L36 7 M62 22 L68 10 M65 16 L71 15 M66 13 L64 7" stroke="#8d5a2b" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
  if (has('ears')) head += `<circle cx="35" cy="17" r="5.5" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/><circle cx="35" cy="17" r="2.6" fill="#ffb3c6"/><circle cx="65" cy="17" r="5.5" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/><circle cx="65" cy="17" r="2.6" fill="#ffb3c6"/>`;
  if (hs === 4 && !hatProp) head += `<path d="M37 26 Q26 22 27 10 Q31 19 39 21 Z M63 26 Q74 22 73 10 Q69 19 61 21 Z" fill="#f1e3c6" stroke="#b9a37a" stroke-width=".8"/>`;
  if (hs === 7 && !hatProp) head += `<path d="M47 19 Q52 4 58 3 Q55 11 56 19 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/>`;
  if (has('mohawk')) head += `<path d="M39 21 l2.5 -8 l3 7 l3 -9 l2.5 9 l2.5 -9 l3 9 l3 -7 l2.5 8 z" fill="#ff3d7f" stroke="#c9184a" stroke-width=".6"/>`;
  head += `<ellipse cx="50" cy="35.5" rx="${(13 * (1 + (buildF(a) - 1) * 0.28)).toFixed(1)}" ry="${(12.5 * (1 + (buildF(a) - 1) * 0.12)).toFixed(1)}" fill="${skin}"/>`;
  if (has('cheeks')) head += `<circle cx="41" cy="40" r="2.6" fill="#ff8fab" opacity=".55"/><circle cx="59" cy="40" r="2.6" fill="#ff8fab" opacity=".55"/>`;
  const helmAt = head.length;
  if (hs === 3) { // beanie
    head += `<path d="M36 31 C36 14 64 14 64 31 Z" fill="${helm}"/><path d="M40 20 L40 28 M45 17.5 L45 28 M50 16.8 L50 28 M55 17.5 L55 28 M60 20 L60 28" stroke="${dk(helm, 85)}" stroke-width="1"/>
      <rect x="35" y="26" width="30" height="6" rx="3" fill="${dk(helm, 85)}"/>`;
  } else if (hs === 5) { // cowboy hat
    head += `<path d="M40 25 Q40 12 50 12 Q60 12 60 25 Z" fill="#a0522d" stroke="#6b3a1f" stroke-width="1"/><path d="M45 13 Q50 17 55 13" stroke="#6b3a1f" stroke-width="1" fill="none"/>
      <ellipse cx="50" cy="26" rx="21" ry="4" fill="#b5652f" stroke="#6b3a1f" stroke-width="1"/><rect x="40" y="22" width="20" height="2.6" fill="${ac}"/>`;
  } else if (hs === 8) { // trapper
    const fur = '#eadfcd';
    head += `<path d="M34.5 29 L33 44 Q36 48 39.5 44.5 L39.5 29 Z M65.5 29 L67 44 Q64 48 60.5 44.5 L60.5 29 Z" fill="${fur}" stroke="#c9b99c" stroke-width=".6"/><path d="M36 30 C36 14 64 14 64 30 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/>
      <rect x="34.5" y="25.6" width="31" height="6" rx="3" fill="${fur}" stroke="#c9b99c" stroke-width=".6"/>`;
  } else if (hs === 9) { // bucket hat
    head += `<path d="M38.5 26 Q38.5 14.5 50 14.5 Q61.5 14.5 61.5 26 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/><path d="M38 24.6 L62 24.6 L68 31 Q50 28.2 32 31 Z" fill="${dk(helm, 88)}" stroke="${dk(helm)}" stroke-width=".8"/><path d="M38.6 23.4 L61.4 23.4" stroke="${ac}" stroke-width="2"/>`;
  } else if (hs === 10) { // earflap knit
    head += `<path d="M35.5 29 L34 43 L39.5 31 Z M64.5 29 L66 43 L60.5 31 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width=".6"/><path d="M34 43 L33.4 49 M66 43 L66.6 49" stroke="${ac}" stroke-width="1"/><circle cx="33.4" cy="49.6" r="1.4" fill="${ac}"/><circle cx="66.6" cy="49.6" r="1.4" fill="${ac}"/>
      <path d="M35.5 31 C35.5 14 64.5 14 64.5 31 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/><path d="M37 26 l3 -3 3 3 3 -3 3 3 3 -3 3 3 3 -3 3 3 3 -3 3 3" stroke="${ac}" stroke-width="1.4" fill="none"/><path d="M40 20 l2.5 -2 2.5 2 2.5 -2 2.5 2 2.5 -2 2.5 2 2.5 -2" stroke="#fff" stroke-width=".9" fill="none" opacity=".8"/>`;
  } else if (hs === 11) { // headband
    head += `<path d="M36.6 31 C36.6 16.5 63.4 16.5 63.4 31 Q57 24 50 24.6 Q43 24 36.6 31 Z" fill="#5a3825"/><path d="M36.8 27.4 Q50 21 63.2 27.4 L63.6 31.6 Q50 25.2 36.4 31.6 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width=".7"/>`;
  } else {
    const half = hs === 1;
    head += half
      ? `<path d="M36 30 C36 13 64 13 64 30 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/><rect x="35" y="28" width="30" height="3" rx="1.5" fill="${dk(helm, 80)}"/>`
      : `<path d="M35 31 C35 15 65 15 65 31 L65 33 L35 33 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/><path d="M40 19 C46 16 55 16 60 19" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    if (hs === 6) head += `<path d="M47 16.5 L47 31 M53 16.5 L53 31" stroke="${ac}" stroke-width="3"/>`;
    if (!half) head += `<path d="M44 18.5 l2 0 M49 17.6 l2 0 M54 18.5 l2 0" stroke="${dk(helm, 60)}" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  if (hatProp) head = head.slice(0, helmAt) + `<path d="M37 31 C37 21 63 21 63 31 Q56 26 50 26.5 Q44 26 37 31 Z" fill="#5a3825"/>`; // hats replace the helmet
  if (has('pompom') && hs !== 5 && !hatProp) head += `<circle cx="50" cy="${hs === 3 ? 14 : 16.5}" r="5" fill="#fff"/><circle cx="48" cy="${hs === 3 ? 13 : 15.5}" r="1.6" fill="#e9ecef"/><circle cx="52.5" cy="${hs === 3 ? 15 : 17.5}" r="1.4" fill="#dee2e6"/>`;
  if (has('gopro')) head += `<rect x="46" y="${hs === 5 ? 9 : 14.5}" width="8" height="6" rx="1.2" fill="#222"/><circle cx="50" cy="${hs === 5 ? 12 : 17.5}" r="1.8" fill="#4cc9f0"/>`;
  if (has('headlamp')) head += `<path d="M35.4 25.6 Q50 21.4 64.6 25.6" stroke="#222" stroke-width="2.4" fill="none"/><rect x="46.2" y="19.6" width="7.6" height="5.6" rx="1.6" fill="#333"/><circle cx="50" cy="22.4" r="2" fill="#fff6b0"/><circle cx="50" cy="22.4" r="3.6" fill="#fff6b0" opacity=".25"/>`;
  if (has('earmuffs')) head += `<path d="M36 34 Q35 11 50 11 Q65 11 64 34" stroke="#555" stroke-width="1.6" fill="none"/><circle cx="35.4" cy="35" r="4.8" fill="${ac}" stroke="${dk(ac, 80)}" stroke-width="1.2" stroke-dasharray="1 .8"/><circle cx="64.6" cy="35" r="4.8" fill="${ac}" stroke="${dk(ac, 80)}" stroke-width="1.2" stroke-dasharray="1 .8"/>`;
  if (has('headphones')) head += `<path d="M36 33 Q35.4 10.6 50 10.6 Q64.6 10.6 64 33" stroke="#111" stroke-width="2.4" fill="none"/><rect x="32" y="29" width="6.4" height="10.4" rx="2.6" fill="#111"/><rect x="61.6" y="29" width="6.4" height="10.4" rx="2.6" fill="#111"/><rect x="33.4" y="31" width="3.6" height="6.4" rx="1.6" fill="${ac}"/><rect x="63" y="31" width="3.6" height="6.4" rx="1.6" fill="${ac}"/>`;
  if (has('unicorn')) head += `<path d="M47.6 19.5 L50 2.5 L52.4 19.5 Z" fill="#fff4c2" stroke="#e0b84a" stroke-width=".6"/><path d="M47.9 16 L52 14.4 M48.5 11.6 L51.6 10.3 M49.1 7.4 L51 6.6" stroke="#e0b84a" stroke-width=".6"/>`;
  if (has('devil')) head += `<path d="M38.5 21.5 Q33 15 36 8 Q38 15.5 42.5 18.6 Z M61.5 21.5 Q67 15 64 8 Q62 15.5 57.5 18.6 Z" fill="#d00000" stroke="#7a0000" stroke-width=".6"/>`;
  if (has('crown')) head += `<path d="M39.5 18.5 L39 8.5 L44.2 13.6 L50 5.5 L55.8 13.6 L61 8.5 L60.5 18.5 Z" fill="#ffd23f" stroke="#b8860b" stroke-width=".8"/><circle cx="50" cy="14.4" r="1.4" fill="#e63946"/><circle cx="43.5" cy="15.6" r="1" fill="#2a9df4"/><circle cx="56.5" cy="15.6" r="1" fill="#22c55e"/>`;
  if (has('halo')) head += `<ellipse cx="50" cy="6.5" rx="11" ry="2.8" fill="none" stroke="#ffe680" stroke-width="3.4" opacity=".35"/><ellipse cx="50" cy="6.5" rx="11" ry="2.8" fill="none" stroke="#ffd23f" stroke-width="1.6"/>`;
  const eyes = `<circle cx="45" cy="34" r="1.5" fill="#222"/><circle cx="55" cy="34" r="1.5" fill="#222"/>`;
  if (ew === 0) head += `<rect x="35.5" y="28.5" width="29" height="10" rx="5" fill="#111"/><rect x="37" y="29.6" width="26" height="7.8" rx="3.9" fill="url(#${g}l)"/><path d="M40 31 L45 31 L42 36 Z" fill="#fff" fill-opacity=".55"/>`;
  else if (ew === 1) head += `<rect x="34" y="27" width="32" height="12.5" rx="6.2" fill="url(#${g}l)" stroke="#111" stroke-width="1"/><path d="M38 29.5 L45 29.5 L40 37 Z" fill="#fff" fill-opacity=".5"/>`;
  else if (ew === 2) head += `${eyes}<circle cx="44.5" cy="34" r="4.4" fill="url(#${g}l)" stroke="#111" stroke-width="1"/><circle cx="55.5" cy="34" r="4.4" fill="url(#${g}l)" stroke="#111" stroke-width="1"/><path d="M48.9 33.4 Q50 32.4 51.1 33.4" stroke="#111" stroke-width="1" fill="none"/>`;
  else if (ew === 3) head += `${eyes}<rect x="36.5" y="${hs === 5 ? 15 : 20}" width="27" height="7" rx="3.5" fill="#111"/><rect x="38" y="${hs === 5 ? 16 : 21}" width="24" height="5" rx="2.5" fill="url(#${g}l)"/>`;
  else if (ew === 5) head += `<path d="M33 27.5 Q50 22.5 67 27.5 L66 38.5 Q50 43 34 38.5 Z" fill="url(#${g}l)" stroke="#111" stroke-width="1"/><path d="M37 28.6 Q44 26.6 49 26.6 L41 37 Z" fill="#fff" fill-opacity=".45"/>`;
  else if (ew === 6) head += `${eyes}<circle cx="45" cy="34" r="3.5" fill="url(#${g}l)" stroke="#b08d57" stroke-width=".8"/><circle cx="55" cy="34" r="3.5" fill="url(#${g}l)" stroke="#b08d57" stroke-width=".8"/><path d="M48.5 33.6 Q50 32.6 51.5 33.6 M41.5 33.4 L36 32.4 M58.5 33.4 L64 32.4" stroke="#b08d57" stroke-width=".7" fill="none"/>`;
  else head += eyes + `<path d="M42 30.5 l5 -.6 M53 29.9 l5 .6" stroke="${dk(skin, 50)}" stroke-width="1" stroke-linecap="round"/>`;
  head += `<path d="M44 43 Q50 47 56 43" stroke="${dk(skin)}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  if (has('tongue')) head += `<path d="M47.6 44.6 Q50 50 52.4 44.6 Z" fill="#ff6b8b" stroke="#c9184a" stroke-width=".5"/><path d="M50 45.2 L50 47.6" stroke="#c9184a" stroke-width=".4"/>`;
  if (has('freckles')) head += [[41.5, 38.4], [43.6, 40], [40.4, 40.8], [58.5, 38.4], [56.4, 40], [59.6, 40.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".6" fill="#a0522d" opacity=".75"/>`).join('');
  if (has('zinc')) head += `<path d="M47.6 36.4 Q50 35 52.4 36.4 L52 40.4 Q50 41.4 48 40.4 Z" fill="#fff"/><path d="M39.6 39.6 h3.4 M57 39.6 h3.4" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`;
  if (has('beard')) head += `<path d="M38 39 Q38 52 50 53 Q62 52 62 39 Q57 44 50 44 Q43 44 38 39 Z" fill="#6b4226"/><path d="M45 44 Q50 46.5 55 44" stroke="#3b2414" stroke-width="1.2" fill="none"/>`;
  if (has('stache')) head += `<path d="M42 41.5 Q46 39 50 41 Q54 39 58 41.5 Q55 43.5 50 42.6 Q45 43.5 42 41.5 Z" fill="#4a2c17"/>`;
  if (has('santabeard')) head += `<path d="M36 36 Q33 59 50 63 Q67 59 64 36 Q60 44.5 50 44.5 Q40 44.5 36 36 Z" fill="#fff" stroke="#e2e2e2" stroke-width=".6"/><path d="M41 47 q2 4 0 8 M46 49 q1.5 4 0 8 M54 49 q-1.5 4 0 8 M59 47 q-2 4 0 8" stroke="#e5e5e5" stroke-width=".6" fill="none"/><path d="M41.6 42 Q46 39.2 50 41.4 Q54 39.2 58.4 42 Q54 44.8 50 43.2 Q46 44.8 41.6 42 Z" fill="#f4f4f4" stroke="#d9d9d9" stroke-width=".4"/>`;
  if (hs === 2) head += `<path d="M36 33 L36 41 Q38 50 50 50 Q62 50 64 41 L64 33 L61 33 L61 40 Q59 46 50 46 Q41 46 39 40 L39 33 Z" fill="${helm}" stroke="${dk(helm)}" stroke-width="1"/><path d="M46 47.5 l8 0" stroke="${dk(helm, 60)}" stroke-width="1.2"/>`;
  if (has('gaiter')) head += `<path d="M37 42 Q50 46 63 42 L62 51 Q50 54 38 51 Z" fill="${ac}" stroke="${dk(ac)}" stroke-width=".8"/><path d="M39 46 Q50 49 61 46" stroke="${dk(ac, 80)}" stroke-width=".6" fill="none"/>`;
  if (has('bandana')) head += `<path d="M37 41 Q50 45.5 63 41 L50 57 Z" fill="${ac}" stroke="${dk(ac)}" stroke-width=".8"/>` + [[44, 45], [50, 47], [56, 45], [47, 50], [53, 50], [50, 53.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="#fff" opacity=".85"/>`).join('');
  if (has('scarf')) head += `<path d="M37 47 Q50 52 63 47 L63 52 Q50 57 37 52 Z" fill="${ac}"/><path d="M58 51 L62 66 L56 66 L54 52 Z" fill="${ac}" stroke="${dk(ac)}" stroke-width=".6"/><path d="M57 63 L62 63" stroke="${dk(ac)}" stroke-width=".8"/>`;
  if (has('lei')) head += [36, 41, 46, 50, 54, 59, 64].map((x, i) => `<circle cx="${x}" cy="${(49 + Math.sin(i / 6 * Math.PI) * 3).toFixed(1)}" r="2.4" fill="${['#ff3d7f', '#ffd23f', '#ff8c00', '#f72585', '#ffd23f', '#ff3d7f', '#ff8c00'][i]}"/>`).join('');
  if (has('parrot')) head += `<g transform="translate(66 40)"><ellipse cx="2" cy="6" rx="4.5" ry="6.5" fill="#22c55e"/><circle cx="2" cy="-1" r="3.6" fill="#e63946"/><path d="M5 -1.5 l3.5 1.2 l-3.2 1.6 z" fill="#ffd23f"/><circle cx="3" cy="-2" r=".8" fill="#111"/><path d="M0 11 l-1.5 5 M3 11 l1.5 5" stroke="#2a9df4" stroke-width="1.6"/></g>`;

  // ---- holiday props
  const yr = String(new Date().getMonth() === 11 ? new Date().getFullYear() + 1 : new Date().getFullYear()).slice(-2);
  if (has('wings')) back = `<path d="M40 56 Q18 40 14 58 Q22 60 20 68 Q30 64 40 66 Z M60 56 Q82 40 86 58 Q78 60 80 68 Q70 64 60 66 Z" fill="#fff" stroke="#ffb3c6" stroke-width="1"/>` + back;
  if (has('sweater')) body += `<path d="${torso}" fill="#c1121f" stroke="#7a0c14" stroke-width="1"/><path d="M37 58 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 M37 76 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3" stroke="#fff" stroke-width="1.4" fill="none"/>
      <path d="M50 61 l0 10 M45.5 63.5 l9 5 M45.5 68.5 l9 -5" stroke="#2b9348" stroke-width="1.6" stroke-linecap="round"/><circle cx="50" cy="66" r="1.4" fill="#ffd23f"/>`;

  if (has('santasuit')) body += `<path d="${torso}" fill="#c1121f" stroke="#7a0c14" stroke-width="1"/>` + clip(`<rect x="47.6" y="44" width="4.8" height="40" fill="#fff"/><rect x="20" y="78.5" width="60" height="4" fill="#fff"/><rect x="20" y="68.5" width="60" height="4.4" fill="#111"/>`) + `<rect x="46.6" y="67.8" width="6.8" height="5.8" rx=".6" fill="none" stroke="#ffd23f" stroke-width="1.3"/>`;
  if (has('elfsuit')) body += `<path d="${torso}" fill="#1f8a4c" stroke="#145c32" stroke-width="1"/>` + clip(`<rect x="20" y="69" width="60" height="4.2" fill="#5a3825"/><path d="M20 82 L24 77 L28 82 L32 77 L36 82 L40 77 L44 82 L48 77 L52 82 L56 77 L60 82 L64 77 L68 82 L72 77 L76 82 L80 77 L80 86 L20 86 Z" fill="#ffd23f"/>`)
    + `<path d="M40 48.5 Q42 54 45 51 Q47 55 50 52 Q53 55 55 51 Q58 54 60 48.5 Q50 51 40 48.5 Z" fill="#fff"/><rect x="47" y="68.4" width="6" height="5.4" rx=".6" fill="none" stroke="#ffd23f" stroke-width="1.2"/>` + [58, 63].map((y) => `<circle cx="50" cy="${y}" r=".9" fill="#ffd23f"/>`).join('');
  if (has('lights')) body += `<path d="M36 54 Q50 64 64 54 M37 68 Q50 78 63 68" stroke="#2b2b2b" stroke-width=".7" fill="none"/>` + [[39,57,'#ff3d7f'],[44,60,'#ffd23f'],[50,61,'#22c55e'],[56,60,'#4cc9f0'],[61,57,'#ff8c00'],[40,71,'#4cc9f0'],[45,74,'#ff3d7f'],[50,75,'#ffd23f'],[55,74,'#22c55e'],[60,71,'#ff3d7f']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="1.4" ry="2" fill="${c}"/>`).join('');
  if (has('bib')) body += `<rect x="41" y="55" width="18" height="14" rx="1.5" fill="#fff" stroke="#bbb" stroke-width=".6"/><rect x="41" y="55" width="18" height="3" rx="1" fill="${ac}"/><text x="50" y="66.8" text-anchor="middle" font-size="7.5" font-weight="900" font-family="Arial, sans-serif" fill="#111">42</text><circle cx="42.5" cy="60" r=".5" fill="#999"/><circle cx="57.5" cy="60" r=".5" fill="#999"/>`;
  if (has('chain')) body += `<path d="M41 50 Q50 66 59 50" stroke="#ffd23f" stroke-width="1.7" fill="none" stroke-dasharray="1.6 .6"/><circle cx="50" cy="58.4" r="1.8" fill="#ffd23f" stroke="#b8860b" stroke-width=".4"/>`;
  if (has('medal')) body += `<path d="M43 50 L50 63 L57 50" stroke="#2a9df4" stroke-width="2.4" fill="none"/><circle cx="50" cy="65.5" r="4" fill="#ffd23f" stroke="#b8860b" stroke-width=".7"/><path d="M50 63 l.8 1.7 1.8 .2 -1.3 1.2 .4 1.8 -1.7 -.9 -1.7 .9 .4 -1.8 -1.3 -1.2 1.8 -.2 z" fill="#b8860b"/>`;
  if (has('bell')) body += `<path d="M41 50 Q50 61 59 50" stroke="#c1121f" stroke-width="1.8" fill="none"/><circle cx="50" cy="59.6" r="3.4" fill="#e0b84a" stroke="#9a7a1e" stroke-width=".6"/><path d="M46.8 59.4 h6.4" stroke="#9a7a1e" stroke-width=".6"/><circle cx="50" cy="61.4" r=".8" fill="#5a4510"/><circle cx="48.8" cy="58.2" r=".7" fill="#fff" opacity=".7"/>`;
  if (has('beads')) body += [[40,'#7b2ff7'],[45,'#22c55e'],[50,'#ffd23f'],[55,'#7b2ff7'],[60,'#22c55e']].map(([x, c], i) => `<circle cx="${x}" cy="${57 + Math.sin((i / 4) * Math.PI) * 6}" r="1.8" fill="${c}"/>`).join('');
  if (has('flag')) head += `<path d="M37 43 Q50 50 63 43 L60 52 Q50 56 40 52 Z" fill="#c1121f"/><path d="M38.5 46 Q50 52 61.5 46" stroke="#fff" stroke-width="1.6" fill="none"/><path d="M45 47 l1 2 M50 48 l1 2 M55 47 l1 2" stroke="#fff" stroke-width="1"/><rect x="40" y="43" width="9" height="5" fill="#1d3557" transform="rotate(10 44 45)"/>`;
  if (has('shamrock')) head += `<g fill="#22c55e" transform="translate(58 40)"><circle cx="0" cy="-1.3" r="1.3"/><circle cx="-1.3" cy=".3" r="1.3"/><circle cx="1.3" cy=".3" r="1.3"/><path d="M0 0 L.6 2.6" stroke="#1a7f37" stroke-width=".6"/></g>`;
  if (has('pumpkin')) head += `<ellipse cx="50" cy="34" rx="17" ry="15" fill="#ff8c00" stroke="#c2410c" stroke-width="1"/><path d="M42 21 Q40 34 42 47 M58 21 Q60 34 58 47 M50 19 L50 49" stroke="#c2410c" stroke-width="1" fill="none" opacity=".7"/><path d="M50 19 q1 -5 4 -6" stroke="#2b9348" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M41 30 l5 -2 l0 5 z M59 30 l-5 -2 l0 5 z" fill="#3b1d00"/><path d="M41 39 l3 3 l3 -2 l3 3 l3 -3 l3 2 l3 -3 q-9 9 -18 0 z" fill="#3b1d00"/>`;
  if (has('heartglasses')) head += `<path d="M44.5 38 l-5 -5 a2.8 2.8 0 0 1 5 -3 a2.8 2.8 0 0 1 5 3 z M55.5 38 l-5 -5 a2.8 2.8 0 0 1 5 -3 a2.8 2.8 0 0 1 5 3 z" fill="#ff3d7f" stroke="#9d0208" stroke-width=".8"/>`;
  if (has('nyglasses')) head += `<text x="50" y="37.5" text-anchor="middle" font-size="10" font-weight="900" font-family="Arial Black, Arial, sans-serif" fill="#ffd23f" stroke="#7a5b00" stroke-width=".6">20${yr}</text>`;
  if (has('groucho')) head += `<circle cx="44.5" cy="33" r="3.6" fill="none" stroke="#111" stroke-width="1.4"/><circle cx="55.5" cy="33" r="3.6" fill="none" stroke="#111" stroke-width="1.4"/><path d="M48 33 L52 33 M41 29.5 Q44.5 27 48 29.5 M52 29.5 Q55.5 27 59 29.5" stroke="#111" stroke-width="1.6" fill="none"/><ellipse cx="50" cy="38.5" rx="2.6" ry="3.4" fill="#f4a6a6"/><path d="M44 42 Q47 40 50 42 Q53 40 56 42 Q53 44 50 43 Q47 44 44 42 Z" fill="#111"/>`;
  const hat = (svgs) => { head += svgs; };
  if (has('santa')) hat(`<path d="M36 27 Q40 10 56 10 Q66 12 70 22 L64 22 Q60 17 57 18 L64 27 Z" fill="#d00000"/><rect x="34" y="24" width="32" height="6" rx="3" fill="#fff"/><circle cx="69" cy="23" r="3.6" fill="#fff"/>`);
  if (has('pilgrim')) hat(`<path d="M40 25 L42 8 L58 8 L60 25 Z" fill="#1d1d1f"/><ellipse cx="50" cy="25.5" rx="19" ry="3.6" fill="#1d1d1f"/><rect x="41.5" y="19" width="17" height="4" fill="#3d3d3d"/><rect x="47" y="18.2" width="6" height="5.6" fill="none" stroke="#e9c46a" stroke-width="1.4"/>`);
  if (has('leprechaun')) hat(`<path d="M40 25 L42 6 L58 6 L60 25 Z" fill="#1a7f37"/><ellipse cx="50" cy="25.5" rx="18" ry="3.4" fill="#1a7f37"/><rect x="41.5" y="18.5" width="17" height="4" fill="#111"/><rect x="47.5" y="17.8" width="5" height="5.4" fill="none" stroke="#ffd23f" stroke-width="1.3"/><g fill="#7ee081" transform="translate(56 12)"><circle cx="0" cy="-1" r="1.2"/><circle cx="-1.1" cy=".4" r="1.2"/><circle cx="1.1" cy=".4" r="1.2"/></g>`);
  if (has('unclesam')) hat(`<path d="M40 25 L42 4 L58 4 L60 25 Z" fill="#fff"/><path d="M41 9 L59 9 M40.6 14 L59.4 14 M40.2 19 L59.8 19" stroke="#d00000" stroke-width="2.6"/><rect x="41" y="20" width="18" height="4.4" fill="#1d3557"/><path d="M48 22.2 l1 -1.4 l1 1.4 l1.6 0 l-1.3 1 l.5 1.5 l-1.8 -.9 l-1.8 .9 l.5 -1.5 l-1.3 -1 z" fill="#fff"/><ellipse cx="50" cy="25.6" rx="18" ry="3.2" fill="#1d3557"/>`);
  if (has('witchhat')) hat(`<path d="M40 25 Q47 14 52 0 Q53 12 62 24 Z" fill="#3c096c"/><ellipse cx="50" cy="25.5" rx="20" ry="3.6" fill="#240046"/><rect x="41" y="19.6" width="19" height="3.6" fill="#ff8c00" transform="rotate(-2 50 21)"/>`);
  if (has('partyhat')) hat(`<path d="M42 23 L52 0 L60 22 Z" fill="#7b2ff7"/><path d="M45 16 L57 14 M47.5 9 L55.5 8" stroke="#ffd23f" stroke-width="2"/><circle cx="52" cy="0" r="3" fill="#ff3d7f"/>`);
  if (has('bunnyears')) hat(`<ellipse cx="42" cy="9" rx="4.4" ry="12" fill="#fff" stroke="#ddd" stroke-width=".8" transform="rotate(-12 42 18)"/><ellipse cx="42" cy="9" rx="2" ry="9" fill="#ffc8dd" transform="rotate(-12 42 18)"/><ellipse cx="58" cy="9" rx="4.4" ry="12" fill="#fff" stroke="#ddd" stroke-width=".8" transform="rotate(14 58 18)"/><ellipse cx="58" cy="9" rx="2" ry="9" fill="#ffc8dd" transform="rotate(14 58 18)"/>`);
  if (has('elfhat')) hat(`<path d="M35 27 Q43 4 60 5.5 Q72 7 75 18 Q67 12.5 62 14.5 L65 27 Z" fill="#1f8a4c" stroke="#145c32" stroke-width=".8"/><path d="M34 24 l3.2 3 3.2 -3 3.2 3 3.2 -3 3.2 3 3.2 -3 3.2 3 3.2 -3 3.2 3 3.2 -3 L66 30 L34 30 Z" fill="#c1121f"/><circle cx="75" cy="19" r="2.6" fill="#ffd23f" stroke="#b8860b" stroke-width=".5"/>`);
  if (has('conductor')) hat(`<path d="M37.6 25 L38.6 13.6 Q50 10.6 61.4 13.6 L62.4 25 Z" fill="#1d2a4a" stroke="#0f172a" stroke-width=".8"/><rect x="38" y="20.6" width="24" height="2.6" fill="#0f172a"/><path d="M38 25 Q50 31.5 62 25 Z" fill="#111"/><rect x="46.6" y="15" width="6.8" height="4.4" rx="1" fill="#ffd23f" stroke="#b8860b" stroke-width=".4"/>`);
  if (has('squirrel')) head += `<g transform="translate(57 9)"><path d="M3 3 Q13 0 10 -9 Q7 -14 3 -9.5 Q8 -5 1.6 1 Z" fill="#a8743f" stroke="#7a4b22" stroke-width=".5"/><ellipse cx="0" cy="3" rx="4.2" ry="3.2" fill="#8d5a2b"/><circle cx="-3.6" cy="-.6" r="2.6" fill="#8d5a2b"/><circle cx="-4.4" cy="-1.2" r=".55" fill="#111"/><circle cx="-2.8" cy="-3.2" r=".9" fill="#7a4b22"/><circle cx="-6" cy="-.2" r=".5" fill="#111"/></g>`;
  if (has('groundhog')) head += `<g transform="translate(26 40)"><ellipse cx="0" cy="6" rx="5" ry="6.5" fill="#8d5a2b"/><circle cx="0" cy="-1" r="4" fill="#9c6b3c"/><circle cx="-1.4" cy="-1.8" r=".8" fill="#111"/><circle cx="1.4" cy="-1.8" r=".8" fill="#111"/><ellipse cx="0" cy=".4" rx="1.2" ry=".8" fill="#3b2414"/><circle cx="-3" cy="-4" r="1.2" fill="#7a4b22"/><circle cx="3" cy="-4" r="1.2" fill="#7a4b22"/></g>`;
  const hxv = Math.max(20, sh + 6), [lx, ly] = board ? [20, 71] : [50 - hxv, 65], [rx, ry] = board ? [80, 71] : [50 + hxv, 65];
  if (has('drumstick')) arms += `<g transform="translate(${lx - 2} ${ly - 4}) rotate(-35)"><ellipse cx="0" cy="-7" rx="4.6" ry="6" fill="#b5651d"/><ellipse cx="-1.2" cy="-8.5" rx="1.6" ry="2.4" fill="#d98c3a"/><rect x="-1" y="-2" width="2" height="6" fill="#f5f0e1"/><circle cx="-1.4" cy="4.4" r="1.4" fill="#f5f0e1"/><circle cx="1.4" cy="4.4" r="1.4" fill="#f5f0e1"/></g>`;
  if (has('sparkler')) arms += `<path d="M${lx} ${ly} L${lx - 8} ${ly - 22}" stroke="#777" stroke-width="1.2"/><g transform="translate(${lx - 8} ${ly - 22})" class="spark">${[0, 45, 90, 135, 180, 225, 270, 315].map((d) => `<path d="M0 0 L${(Math.cos(d * Math.PI / 180) * 5).toFixed(1)} ${(Math.sin(d * Math.PI / 180) * 5).toFixed(1)}" stroke="#ffd23f" stroke-width="1"/>`).join('')}<circle r="1.8" fill="#fff"/></g>`;
  if (has('basket')) arms += `<g transform="translate(${lx} ${ly + 2})"><path d="M-6 0 Q0 -10 6 0" stroke="#a0522d" stroke-width="1.4" fill="none"/><path d="M-7 0 L7 0 L5 7 L-5 7 Z" fill="#d4a373" stroke="#a0522d" stroke-width=".8"/><ellipse cx="-3" cy="-.6" rx="2" ry="2.6" fill="#ffafcc"/><ellipse cx="1" cy="-1.2" rx="2" ry="2.6" fill="#a2d2ff"/><ellipse cx="4" cy="-.4" rx="1.8" ry="2.4" fill="#ffd23f"/></g>`;
  if (has('balloon')) arms += `<path d="M${lx} ${ly} Q${lx - 6} ${ly - 30} ${lx - 2} ${ly - 50}" stroke="#999" stroke-width=".7" fill="none"/><ellipse cx="${lx - 2}" cy="${ly - 58}" rx="7" ry="8.6" fill="#ff3d7f"/><path d="M${lx - 4} ${ly - 62} q1 -3 3 -3" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/><path d="M${lx - 3} ${ly - 49.5} l1 -1.4 l1 1.4 z" fill="#ff3d7f"/>`;
  const inHand = (x, y, svg) => { arms += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${svg}</g>`; };
  if (has('coffee')) inHand(rx, ry, `<path d="M-3.5 -10 L3.5 -10 L2.8 0 L-2.8 0 Z" fill="#fff" stroke="#bbb" stroke-width=".5"/><rect x="-4" y="-11.6" width="8" height="2.2" rx=".8" fill="#5a3825"/><rect x="-3.2" y="-6.6" width="6.4" height="3" fill="#c08552"/>`);
  if (has('beer')) inHand(rx, ry, `<path d="M3 -9 q4 0 4 3.5 q0 3.5 -4 3.5" stroke="#b37a00" stroke-width="1.3" fill="none"/><rect x="-4" y="-11" width="7.5" height="10.5" rx="1" fill="#f2a900" stroke="#b37a00" stroke-width=".6"/><path d="M-4.6 -10.4 q1 -3 3.4 -1.4 q2 -2.4 4.4 0 q1.6 -.6 1.4 1.4 Z" fill="#fff"/>`);
  if (has('moosemug')) inHand(rx, ry, `<path d="M4 -9.5 q4.5 0 4.5 3.8 q0 3.8 -4.5 3.8" stroke="#e8dfc8" stroke-width="1.6" fill="none"/><rect x="-4.6" y="-12" width="9.2" height="11.5" rx="1.6" fill="#f5f0e1" stroke="#b5a98a" stroke-width=".6"/><ellipse cx="0" cy="-12" rx="4.4" ry="1" fill="#f3e2b3"/>
    <path d="M-2.6 -10 l-2.4 -3.4 M-4 -12 l-1.8 .4 M2.6 -10 l2.4 -3.4 M4 -12 l1.8 .4" stroke="#8d5a2b" stroke-width="1" stroke-linecap="round"/><ellipse cx="0" cy="-6.6" rx="2.8" ry="3.2" fill="#8d5a2b"/><ellipse cx="0" cy="-4.6" rx="1.8" ry="1.4" fill="#6b4226"/><circle cx="-1.1" cy="-7.6" r=".45" fill="#111"/><circle cx="1.1" cy="-7.6" r=".45" fill="#111"/>`);
  if (has('cocoa')) inHand(rx, ry, `<path d="M-1.5 -13 q-1.5 -2 0 -4 M1.5 -13 q1.5 -2 0 -4" stroke="#fff" stroke-width=".7" fill="none" opacity=".7"/><path d="M3.6 -8.6 q3.6 0 3.6 3 q0 3 -3.6 3" stroke="#a4161a" stroke-width="1.3" fill="none"/><rect x="-4" y="-10.5" width="8" height="10" rx="1.5" fill="#c1121f"/><ellipse cy="-10.5" rx="4" ry="1.1" fill="#5a3825"/><rect x="-2.6" y="-12" width="2" height="2" rx=".5" fill="#fff"/><rect x=".4" y="-12.4" width="2" height="2" rx=".5" fill="#fff"/><path d="M-4 -5 h8" stroke="#fff" stroke-width=".8" stroke-dasharray="1 1"/>`);
  if (has('pizza')) inHand(lx, ly, `<path d="M-5 -2 L5 -2 L0 -15 Z" fill="#f4c542" stroke="#d08c29" stroke-width=".6"/><path d="M-5.6 -1.6 L5.6 -1.6" stroke="#c9822b" stroke-width="2.2" stroke-linecap="round"/><circle cx="-1.4" cy="-5" r="1.2" fill="#c1121f"/><circle cx="1.6" cy="-7.6" r="1.1" fill="#c1121f"/><circle cx="0" cy="-10.8" r=".9" fill="#c1121f"/>`);
  if (has('snowball')) inHand(lx, ly, `<circle cy="-4" r="4.6" fill="#fff" stroke="#cfe2f3" stroke-width=".8"/><circle cx="-1.4" cy="-5.4" r="1.2" fill="#e6f1fb"/>`);
  if (has('syrup')) inHand(lx, ly, `<path d="M-3 0 L-3 -8 Q-3 -10 -1 -11 L-1 -14 L1 -14 L1 -11 Q3 -10 3 -8 L3 0 Z" fill="#b5651d" stroke="#7a3e0f" stroke-width=".6"/><rect x="-2.6" y="-7.2" width="5.2" height="4" fill="#f5f0e1"/><path d="M-1.2 -5.2 l1.2 -1.2 1.2 1.2 -1.2 1.2 z" fill="#c1121f"/><rect x="-1.3" y="-15.6" width="2.6" height="1.8" fill="#c1121f"/>`);
  if (has('candycane')) inHand(lx, ly, `<path d="M0 3 L0 -14 Q0 -18.5 3.6 -18.5 Q7.2 -18.5 7.2 -14.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M0 3 L0 -14 Q0 -18.5 3.6 -18.5 Q7.2 -18.5 7.2 -14.5" stroke="#e63946" stroke-width="2.4" fill="none" stroke-dasharray="1.6 1.6"/>`);
  if (has('ticket')) inHand(lx, ly, `<g transform="rotate(-18)"><rect x="-7" y="-10" width="13" height="7.4" rx="1" fill="#f4c542" stroke="#b8860b" stroke-width=".6"/><path d="M-3 -10 v7.4" stroke="#b8860b" stroke-width=".6" stroke-dasharray=".8 .6"/><circle cx="0" cy="-6.3" r=".9" fill="#7a5b00"/><circle cx="3" cy="-6.3" r=".9" fill="#7a5b00"/><path d="M-6 -6.3 h2" stroke="#7a5b00" stroke-width=".7"/></g>`);

  return { defs, back, side, top, legs, body, arms, head, board };
}

/** SVG of the rider. mode 'full' = whole body on gear, 'badge' = head & shoulders in a circle (map pins, lists). */
export function avatarSvg(a, { size = 120, mode = 'full', cls = '' } = {}) {
  const L = avatarLayers(a), o = normAv(a), jk = jacketColor(o);
  if (mode === 'badge') {
    const id = `b${++uid}`;
    return `<svg class="av ${cls}" viewBox="22 4 56 56" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${L.defs}
      <clipPath id="${id}"><circle cx="50" cy="32" r="28"/></clipPath>
      <circle cx="50" cy="32" r="28" fill="#cfe8ff"/>
      <g clip-path="url(#${id})">${L.back}<path d="M28 70 Q28 48 50 48 Q72 48 72 70 Z" fill="${jk}"/>${L.head}</g>
      <circle cx="50" cy="32" r="27.2" fill="none" stroke="#fff" stroke-width="1.6"/></svg>`;
  }
  return `<svg class="av ${cls}" viewBox="0 0 100 112" width="${size}" height="${size * 1.12}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${L.defs}
    <ellipse cx="50" cy="106" rx="34" ry="4" fill="#000" opacity=".18"/>${L.back}${L.side}${L.legs}${L.body}${L.arms}${L.head}</svg>`;
}

/** 3D rig markup: each body part is extruded into a stack of slices (front = full art, the rest darker and
 *  rounded off toward the back), so the rider has real thickness from any angle. Skis/board lie flat on the snow. */
export function avatar3d(a) {
  const L = avatarLayers(a), F = buildF(a);
  const svg = (inner, vb = '0 0 100 112') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${L.defs}${inner}</svg>`;
  // n slices from z=front to z=front-depth; scale tapers like a rounded back; origin = part centre (in %)
  const stack = (inner, { front, depth, n, ox = 50, oy = 50, round = 0.6 }) => {
    if (!inner) return '';
    const art = svg(inner); let out = '';
    for (let i = n - 1; i >= 0; i--) {
      const t = n === 1 ? 0 : i / (n - 1), z = front - depth * t; // t=0 front … 1 back
      const sc = 1 - round * (1 - Math.sqrt(Math.max(0, 1 - t * t)));
      out += `<div class="av3d-s${i === 0 ? ' face' : ''}" style="transform:translateZ(${z.toFixed(1)}px) scale(${sc.toFixed(3)});transform-origin:${ox}% ${oy}%">${art}</div>`;
    }
    return out;
  };
  const bodyD = 10 * F, headD = 16 + (F - 1) * 4, o = normAv(a);
  const skin = AV.skin[o.skin], helm = AV.color[o.helmet], jk = jacketColor(o), pt = pantsColor(o);
  // a profile card turned 90° through the middle of a part, so the rider is solid when seen side-on
  const side = (topPx, hPx, depth, zFront, inner) => `<div class="av3d-side" style="top:${topPx}px;height:${hPx}px;width:${depth.toFixed(1)}px;margin-left:${(-depth / 2).toFixed(1)}px;transform:translateZ(${(zFront - depth / 2).toFixed(1)}px) rotateY(90deg)">
      <svg viewBox="0 0 ${depth.toFixed(1)} ${hPx}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner(depth, hPx)}</svg></div>`;
  const headFront = headD / 2 + 3, legsFront = 5 * Math.min(F, 1.3), legsD = 10 * Math.min(F, 1.3);
  const hat = o.helmStyle === 3 || o.helmStyle === 5 ? helm : helm;
  const headSide = side(27, 46, headD, headFront, (w, h) => `<ellipse cx="${w / 2}" cy="${h * 0.6}" rx="${w / 2}" ry="${h * 0.38}" fill="${skin}"/>
      <path d="M0 ${h * 0.5} Q0 0 ${w / 2} 0 Q${w} 0 ${w} ${h * 0.5} Z" fill="${hat}"/><rect x="0" y="${h * 0.44}" width="${w}" height="${h * 0.13}" fill="#111"/>
      <ellipse cx="${w * 0.45}" cy="${h * 0.66}" rx="${w * 0.1}" ry="${h * 0.07}" fill="${dk(skin, 80)}"/>`);
  const bodySide = side(70, 54, bodyD * 2, bodyD, (w, h) => `<rect x="0" y="0" width="${w}" height="${h}" rx="${Math.min(w, h) * 0.45}" fill="${dk(jk, 82)}"/>
      <rect x="${w * 0.15}" y="${h * 0.12}" width="${w * 0.7}" height="${h * 0.55}" rx="${w * 0.3}" fill="${dk(jk, 70)}"/>`);
  const legsSide = side(118, 34, legsD, legsFront, (w, h) => `<rect x="0" y="0" width="${w}" height="${h}" rx="${w * 0.35}" fill="${dk(pt, 80)}"/>`
      + (L.board ? '' : `<rect x="${-w * 0.1}" y="${h * 0.86}" width="${w * 1.2}" height="${h * 0.14}" rx="2" fill="#222"/>`));
  return `<div class="av3d-rig ${L.board ? 'board' : 'ski'}">
    <div class="av3d-shadow"></div>
    <div class="av3d-gear">${svg(L.top, '0 0 100 40')}</div>
    <div class="av3d-l back">${stack(L.back, { front: -bodyD - 1, depth: 4, n: 3, ox: 50, oy: 60, round: 0.1 })}</div>
    <div class="av3d-l legs">${legsSide}${stack(L.legs, { front: 5 * Math.min(F, 1.3), depth: 10 * Math.min(F, 1.3), n: 8, ox: 50, oy: 80, round: 0.2 })}</div>
    <div class="av3d-l body">${bodySide}${stack(L.body, { front: bodyD, depth: bodyD * 2, n: 12, ox: 50, oy: 58, round: 0.45 })}</div>
    <div class="av3d-l head">${headSide}${stack(L.head, { front: headD / 2 + 3, depth: headD, n: 12, ox: 50, oy: 32, round: 0.55 })}</div>
    <div class="av3d-l arms">${stack(L.arms, { front: bodyD + 4, depth: 5, n: 3, ox: 50, oy: 55, round: 0 })}</div>
  </div>`;
}

/** Colors + body factor the 3D viewer needs. */
export function palette3d(raw) {
  const o = normAv(raw);
  return { o, P: { F: buildF(o), skin: AV.skin[o.skin], helm: AV.color[o.helmet], gear: AV.color[o.gear], jacket: jacketColor(o), acc: AV.color[o.accent],
    pants: pantsColor(o), gloves: AV.color[o.gloves], lens1: AV.lens[o.lens][0], lens2: AV.lens[o.lens][1] } };
}
