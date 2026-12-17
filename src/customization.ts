import { PlayerTankCustomization, TankCustomization, TankModelId } from './types';

export const DEFAULT_P1_CUSTOMIZATION: PlayerTankCustomization = {
  mainColor: '#2c548a',
  secondaryColor: '#4b4e54',
  tankModel: 'vanguard',
  shellColor: '#f6b94e',
};

export const DEFAULT_P2_CUSTOMIZATION: PlayerTankCustomization = {
  mainColor: '#b83a2d',
  secondaryColor: '#4b4e54',
  tankModel: 'bastion',
  shellColor: '#f6b94e',
};

export const DEFAULT_CUSTOMIZATION: TankCustomization = {
  unlocked: false,
  ...DEFAULT_P1_CUSTOMIZATION,
  p2: { ...DEFAULT_P2_CUSTOMIZATION },
};

export interface TankModelSpec {
  id: TankModelId;
  name: string;
  role: string;
  hullOriginY: number;
  turretPivotX: number;
  turretPivotY: number;
  rimXMin: number;
  rimXMax: number;
  rimYMax: number;
}

export const TANK_MODEL_ORDER: TankModelId[] = ['vanguard', 'bastion', 'ironclad', 'viper'];

export const SECRET_TANK_MODELS: readonly TankModelId[] = ['ironclad', 'viper'];

export function isSecretTankModel(model: TankModelId): boolean {
  return model === 'ironclad' || model === 'viper';
}

export const TANK_MODEL_SPECS: Record<TankModelId, TankModelSpec> = {
  vanguard: {
    id: 'vanguard',
    name: 'VANGUARD',
    role: 'CLASSIC ASSAULT',
    hullOriginY: 250 / 256,
    turretPivotX: 294,
    turretPivotY: 120,
    rimXMin: 204,
    rimXMax: 318,
    rimYMax: 134,
  },
  ironclad: {
    id: 'ironclad',
    name: 'IRONCLAD',
    role: 'RIVETED RAIDER',
    hullOriginY: 252 / 256,
    turretPivotX: 300, // 512 - 212 (mirrored enemy hull facing right)
    turretPivotY: 108,
    rimXMin: 174,
    rimXMax: 326,
    rimYMax: 132,
  },
  bastion: {
    id: 'bastion',
    name: 'BASTION',
    role: 'SIEGE FORTRESS',
    hullOriginY: 250 / 256,
    turretPivotX: 310,
    turretPivotY: 106,
    rimXMin: 156,
    rimXMax: 318,
    rimYMax: 128,
  },
  viper: {
    id: 'viper',
    name: 'VIPER',
    role: 'ANGLED ARTILLERY',
    hullOriginY: 250 / 256,
    turretPivotX: 312,
    turretPivotY: 114,
    rimXMin: 152,
    rimXMax: 320,
    rimYMax: 132,
  },
};

export interface ColorSwatch {
  name: string;
  hex: string;
}

export const MAIN_COLOR_SWATCHES: ColorSwatch[] = [
  { name: 'Navy Blue', hex: '#2c548a' },
  { name: 'Crimson', hex: '#b83a2d' },
  { name: 'Olive Drab', hex: '#4e6e3a' },
  { name: 'Desert Sand', hex: '#c49647' },
  { name: 'Cobalt Teal', hex: '#1d7d7d' },
  { name: 'Royal Plum', hex: '#6c3e8c' },
  { name: 'Blaze Rust', hex: '#d45e26' },
  { name: 'Steel Slate', hex: '#596775' },
];

export const SECONDARY_COLOR_SWATCHES: ColorSwatch[] = [
  { name: 'Dark Grey', hex: '#4b4e54' },
  { name: 'Charcoal', hex: '#2a2d32' },
  { name: 'Warm Brass', hex: '#9e7634' },
  { name: 'Rusted Iron', hex: '#7a4228' },
  { name: 'Silver Steel', hex: '#9aa3ac' },
  { name: 'Hazard Gold', hex: '#d49d28' },
  { name: 'Slate Navy', hex: '#394b61' },
  { name: 'Oxide Red', hex: '#6e2924' },
];

export const SHELL_COLOR_SWATCHES: ColorSwatch[] = [
  { name: 'Classic Amber', hex: '#f6b94e' },
  { name: 'Solar Red', hex: '#ff4b3a' },
  { name: 'Plasma Cyan', hex: '#38d9ff' },
  { name: 'Venom Lime', hex: '#7dff4a' },
  { name: 'Violet Nova', hex: '#c85cff' },
  { name: 'Hot Magenta', hex: '#ff4da6' },
  { name: 'Molten Orange', hex: '#ff7b29' },
  { name: 'Frost White', hex: '#d8f0ff' },
];

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (!Number.isFinite(num)) return { r: 44, g: 84, b: 138 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToNumber(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (r << 16) | (g << 8) | b;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    clamp(r).toString(16).padStart(2, '0') +
    clamp(g).toString(16).padStart(2, '0') +
    clamp(b).toString(16).padStart(2, '0')
  );
}

export function shadeHex(hex: string, factor: number): string {
  const { r, g, b } = hexToRgb(hex);
  if (factor >= 0) {
    return rgbToHex(r + (255 - r) * factor, g + (255 - g) * factor, b + (255 - b) * factor);
  }
  const f = 1 + factor;
  return rgbToHex(r * f, g * f, b * f);
}

export function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val);
}

function sanitizePlayerCustomization(
  raw: unknown,
  defaults: PlayerTankCustomization,
  unlocked: boolean,
): PlayerTankCustomization {
  if (!raw || typeof raw !== 'object') {
    return { ...defaults };
  }
  const obj = raw as Record<string, unknown>;
  let model: TankModelId =
    typeof obj.tankModel === 'string' && (TANK_MODEL_ORDER as string[]).includes(obj.tankModel)
      ? (obj.tankModel as TankModelId)
      : defaults.tankModel;
  if (!unlocked && isSecretTankModel(model)) {
    model = defaults.tankModel;
  }
  return {
    mainColor: isValidHexColor(obj.mainColor) ? obj.mainColor.toLowerCase() : defaults.mainColor,
    secondaryColor: isValidHexColor(obj.secondaryColor) ? obj.secondaryColor.toLowerCase() : defaults.secondaryColor,
    tankModel: model,
    shellColor: isValidHexColor(obj.shellColor) ? obj.shellColor.toLowerCase() : defaults.shellColor,
  };
}

export function sanitizeCustomization(raw: unknown): TankCustomization {
  if (!raw || typeof raw !== 'object') {
    return {
      unlocked: false,
      ...DEFAULT_P1_CUSTOMIZATION,
      p2: { ...DEFAULT_P2_CUSTOMIZATION },
    };
  }
  const obj = raw as Record<string, unknown>;
  const unlocked = Boolean(obj.unlocked);
  const p1 = sanitizePlayerCustomization(obj, DEFAULT_P1_CUSTOMIZATION, unlocked);
  const p2 = sanitizePlayerCustomization(obj.p2, DEFAULT_P2_CUSTOMIZATION, unlocked);
  return {
    unlocked,
    ...p1,
    p2,
  };
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

/**
 * Recolors a sprite-based hull (vanguard, ironclad, bastion, or viper) on a 512x256 canvas
 * preserving outlines, rivets, rust weathering, hazard stripes, cyan optics, and luminance shading.
 */
function renderSpriteTankHull(
  ctx: CanvasRenderingContext2D,
  srcImg: HTMLImageElement | HTMLCanvasElement,
  model: TankModelId,
  mainColor: string,
  secondaryColor: string,
): void {
  ctx.clearRect(0, 0, 512, 256);
  ctx.save();
  if (model === 'ironclad') {
    // Mirror enemy_tank_hull so it faces right for Player 1
    ctx.translate(512, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(srcImg, 0, 0, 512, 256);
  ctx.restore();

  const isDefaultVanguard =
    model === 'vanguard' &&
    mainColor.toLowerCase() === DEFAULT_CUSTOMIZATION.mainColor &&
    secondaryColor.toLowerCase() === DEFAULT_CUSTOMIZATION.secondaryColor;
  if (isDefaultVanguard) {
    return;
  }

  const mainRgb = hexToRgb(mainColor);
  const secRgb = hexToRgb(secondaryColor);
  const [mainH, mainS, mainL] = rgbToHsl(mainRgb.r, mainRgb.g, mainRgb.b);
  const [secH, secS, secL] = rgbToHsl(secRgb.r, secRgb.g, secRgb.b);

  const img = ctx.getImageData(0, 0, 512, 256);
  const data = img.data;

  // Baseline luminance of the source main paint so target brightness feels true
  const srcMainBaseL = model === 'vanguard' ? 0.36 : 0.44;
  const srcSecBaseL = 0.31;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 20) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [h, s, l] = rgbToHsl(r, g, b);

    // Keep crisp dark outlines intact
    if (l < 0.13) continue;

    let isMain = false;
    let isSecondary = false;

    if (model === 'vanguard') {
      // Blue painted armor plates (hue ~195..245 deg -> 0.54..0.68)
      if (b > r + 14 && b > g + 4 && s > 0.16 && h >= 0.5 && h <= 0.72) {
        // Keep the pale cyan/white viewport rectangle slightly tinted or light
        isMain = true;
      } else if (s < 0.18 && l >= 0.16 && l <= 0.58) {
        // Dark grey skirt trim, road wheels, track frame
        isSecondary = true;
      }
    } else {
      // Ironclad / Bastion / Viper (red armor plates): hue near 0/1 (red-orange),
      // excluding yellow hazard stripes and glowing cyan vision slits/optics.
      const isYellowHazard =
        (r > 175 && g > 130 && b < 85) || (h >= 0.09 && h <= 0.18 && s > 0.3 && r > 105 && g > 80);
      const isCyanOptic = h >= 0.44 && h <= 0.58 && s > 0.35 && g > r + 24 && b > r + 24;
      const isRedHue = h < 0.08 || h > 0.92;
      if (!isYellowHazard && !isCyanOptic && isRedHue && r > b + 20 && s > 0.22) {
        isMain = true;
      } else if (!isYellowHazard && !isCyanOptic && s < 0.18 && l >= 0.16 && l <= 0.58) {
        isSecondary = true;
      }
    }

    if (isMain) {
      const lRatio = l / srcMainBaseL;
      const targetL = Math.max(0.1, Math.min(0.88, mainL * (0.45 + 0.55 * lRatio)));
      const targetS = Math.max(0.04, Math.min(1, mainS * (0.75 + 0.35 * s)));
      const out = hslToRgb(mainH, targetS, targetL);
      data[i] = out.r;
      data[i + 1] = out.g;
      data[i + 2] = out.b;
    } else if (isSecondary) {
      const lRatio = l / srcSecBaseL;
      const targetL = Math.max(0.1, Math.min(0.82, secL * (0.45 + 0.55 * lRatio)));
      const targetS = Math.max(0, Math.min(0.95, secS));
      const out = hslToRgb(secH, targetS, targetL);
      data[i] = out.r;
      data[i + 1] = out.g;
      data[i + 2] = out.b;
    }
  }

  ctx.putImageData(img, 0, 0);
}

function drawRivets(
  ctx: CanvasRenderingContext2D,
  points: [number, number][],
  radius = 2.3,
  fill = '#1d1a18',
  highlight = 'rgba(255,255,255,0.22)',
): void {
  for (const [x, y] of points) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrackSystem(
  ctx: CanvasRenderingContext2D,
  xLeft: number,
  xRight: number,
  yTop: number,
  yBottom: number,
  wheelCount: number,
  secColor: string,
  wheelRadius: number,
): void {
  const outline = '#1b1816';
  const trackFill = '#2a2725';
  const secDark = shadeHex(secColor, -0.32);
  const secMid = secColor;
  const secLight = shadeHex(secColor, 0.22);

  // Outer rubber/steel caterpillar loop
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(xLeft + 26, yTop);
  ctx.lineTo(xRight - 26, yTop);
  ctx.quadraticCurveTo(xRight + 6, yTop, xRight + 2, yTop + 26);
  ctx.lineTo(xRight - 22, yBottom - 4);
  ctx.quadraticCurveTo(xRight - 28, yBottom + 2, xRight - 40, yBottom + 2);
  ctx.lineTo(xLeft + 40, yBottom + 2);
  ctx.quadraticCurveTo(xLeft + 28, yBottom + 2, xLeft + 22, yBottom - 4);
  ctx.lineTo(xLeft - 2, yTop + 26);
  ctx.quadraticCurveTo(xLeft - 6, yTop, xLeft + 26, yTop);
  ctx.closePath();

  ctx.fillStyle = trackFill;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Inner dark cavity
  ctx.beginPath();
  ctx.moveTo(xLeft + 30, yTop + 10);
  ctx.lineTo(xRight - 30, yTop + 10);
  ctx.lineTo(xRight - 36, yBottom - 7);
  ctx.lineTo(xLeft + 36, yBottom - 7);
  ctx.closePath();
  ctx.fillStyle = '#181513';
  ctx.fill();

  // Tread cleats along bottom
  ctx.fillStyle = '#3b3632';
  for (let tx = xLeft + 40; tx <= xRight - 42; tx += 14) {
    ctx.fillRect(tx, yBottom - 2, 8, 5);
  }

  // Front & rear drive sprockets
  const sprocketY = yTop + 24;
  const sprockets = [xLeft + 22, xRight - 22];
  for (const sx of sprockets) {
    ctx.beginPath();
    ctx.arc(sx, sprocketY, 17, 0, Math.PI * 2);
    ctx.fillStyle = secDark;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx, sprocketY, 8, 0, Math.PI * 2);
    ctx.fillStyle = secLight;
    ctx.fill();
    ctx.stroke();
  }

  // Road wheels along bottom
  const span = xRight - 46 - (xLeft + 46);
  const wheelY = yBottom - wheelRadius - 2;
  for (let i = 0; i < wheelCount; i++) {
    const t = wheelCount === 1 ? 0.5 : i / (wheelCount - 1);
    const wx = xLeft + 46 + t * span;
    ctx.beginPath();
    ctx.arc(wx, wheelY, wheelRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#2d2926';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(wx, wheelY, wheelRadius * 0.68, 0, Math.PI * 2);
    ctx.fillStyle = secMid;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(wx, wheelY, wheelRadius * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = secLight;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Brand-new Model 3: BASTION — Heavy Armored Siege Hull (512x256, facing right)
 */
function renderBastionTankHull(ctx: CanvasRenderingContext2D, mainColor: string, secondaryColor: string): void {
  ctx.clearRect(0, 0, 512, 256);

  const outline = '#1b1816';
  const mainDark = shadeHex(mainColor, -0.28);
  const mainMid = mainColor;
  const mainLight = shadeHex(mainColor, 0.22);
  const secDark = shadeHex(secondaryColor, -0.26);
  const secMid = secondaryColor;
  const secLight = shadeHex(secondaryColor, 0.2);

  // 1. Heavy wide tracks with 6 road wheels
  drawTrackSystem(ctx, 94, 422, 178, 246, 6, secondaryColor, 18);

  // 2. Rear siege recoil spade / exhaust block
  ctx.beginPath();
  ctx.moveTo(92, 176);
  ctx.lineTo(78, 160);
  ctx.lineTo(96, 152);
  ctx.lineTo(116, 176);
  ctx.closePath();
  ctx.fillStyle = secDark;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // 3. Upper main chassis deck
  ctx.beginPath();
  ctx.moveTo(106, 178);
  ctx.lineTo(124, 148);
  ctx.lineTo(368, 146);
  ctx.lineTo(418, 170);
  ctx.lineTo(426, 182);
  ctx.lineTo(96, 182);
  ctx.closePath();
  const hullGrad = ctx.createLinearGradient(0, 144, 0, 188);
  hullGrad.addColorStop(0, mainLight);
  hullGrad.addColorStop(0.55, mainMid);
  hullGrad.addColorStop(1, mainDark);
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Engine grille louvers on rear deck
  ctx.fillStyle = secDark;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.fillRect(132, 154, 52, 16);
  ctx.strokeRect(132, 154, 52, 16);
  ctx.strokeStyle = '#181513';
  ctx.lineWidth = 2;
  for (let gx = 140; gx <= 176; gx += 8) {
    ctx.beginPath();
    ctx.moveTo(gx, 155);
    ctx.lineTo(gx, 169);
    ctx.stroke();
  }

  // Heavy frontal prow / dozer bumper
  ctx.beginPath();
  ctx.moveTo(394, 168);
  ctx.lineTo(432, 176);
  ctx.lineTo(426, 208);
  ctx.lineTo(396, 212);
  ctx.closePath();
  ctx.fillStyle = secMid;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // 4. Heavy bolted side-skirt armor plates (Main upper + Secondary lower trim)
  ctx.beginPath();
  ctx.moveTo(104, 178);
  ctx.lineTo(410, 178);
  ctx.lineTo(400, 218);
  ctx.lineTo(116, 218);
  ctx.closePath();
  ctx.fillStyle = mainMid;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Secondary lower trim band along skirt
  ctx.beginPath();
  ctx.moveTo(111, 202);
  ctx.lineTo(404, 202);
  ctx.lineTo(400, 218);
  ctx.lineTo(116, 218);
  ctx.closePath();
  ctx.fillStyle = secMid;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Vertical skirt armor plate seams
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  for (const sx of [168, 232, 296, 356]) {
    ctx.beginPath();
    ctx.moveTo(sx, 178);
    ctx.lineTo(sx, 218);
    ctx.stroke();
  }

  // Subtle rust weathering patches on skirt
  ctx.fillStyle = 'rgba(128, 66, 32, 0.32)';
  ctx.fillRect(172, 194, 24, 9);
  ctx.fillRect(300, 180, 18, 12);
  ctx.fillRect(126, 182, 14, 16);

  // 5. Massive low-profile polygonal fortress turret
  ctx.beginPath();
  ctx.moveTo(180, 148);
  ctx.lineTo(168, 114);
  ctx.lineTo(196, 94);
  ctx.lineTo(310, 94);
  ctx.lineTo(334, 116);
  ctx.lineTo(324, 148);
  ctx.closePath();
  const turGrad = ctx.createLinearGradient(0, 92, 0, 150);
  turGrad.addColorStop(0, mainLight);
  turGrad.addColorStop(0.5, mainMid);
  turGrad.addColorStop(1, mainDark);
  ctx.fillStyle = turGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Turret bustle armor box (Secondary color)
  ctx.beginPath();
  ctx.moveTo(176, 108);
  ctx.lineTo(154, 112);
  ctx.lineTo(158, 138);
  ctx.lineTo(178, 138);
  ctx.closePath();
  ctx.fillStyle = secMid;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Commander cupola hatch on top
  ctx.beginPath();
  ctx.moveTo(208, 94);
  ctx.lineTo(214, 80);
  ctx.lineTo(256, 80);
  ctx.lineTo(262, 94);
  ctx.closePath();
  ctx.fillStyle = secLight;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Armored vision slit
  ctx.fillStyle = '#a8d6f5';
  ctx.fillRect(216, 108, 28, 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = outline;
  ctx.strokeRect(216, 108, 28, 8);

  // Heavy circular gun mantlet collar at turretPivot (304, 122)
  ctx.beginPath();
  ctx.arc(304, 122, 17, 0, Math.PI * 2);
  ctx.fillStyle = secDark;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(304, 122, 9, 0, Math.PI * 2);
  ctx.fillStyle = secLight;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Crisp rivets across turret & skirts
  drawRivets(ctx, [
    [186, 104], [202, 102], [272, 102], [300, 102],
    [188, 138], [224, 138], [260, 138],
    [126, 186], [156, 186], [182, 186], [220, 186],
    [246, 186], [284, 186], [310, 186], [344, 186], [372, 186],
  ]);
}

/**
 * Brand-new Model 4: VIPER — Sleek Angled Artillery Hull (512x256, facing right)
 */
function renderViperTankHull(ctx: CanvasRenderingContext2D, mainColor: string, secondaryColor: string): void {
  ctx.clearRect(0, 0, 512, 256);

  const outline = '#1b1816';
  const mainDark = shadeHex(mainColor, -0.26);
  const mainMid = mainColor;
  const mainLight = shadeHex(mainColor, 0.24);
  const secDark = shadeHex(secondaryColor, -0.28);
  const secMid = secondaryColor;
  const secLight = shadeHex(secondaryColor, 0.24);

  // 1. High-clearance sleek track assembly with 5 large road wheels
  drawTrackSystem(ctx, 104, 412, 182, 246, 5, secondaryColor, 20);

  // 2. Twin angled rear exhaust pipes
  ctx.save();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.5;
  ctx.fillStyle = secDark;
  ctx.beginPath();
  ctx.moveTo(106, 168);
  ctx.lineTo(86, 146);
  ctx.lineTo(96, 140);
  ctx.lineTo(118, 164);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. Sharp wedge-shaped low-slung main chassis
  ctx.beginPath();
  ctx.moveTo(104, 184);
  ctx.lineTo(122, 154);
  ctx.lineTo(318, 150);
  ctx.lineTo(424, 174);
  ctx.lineTo(430, 188);
  ctx.lineTo(396, 198);
  ctx.lineTo(110, 196);
  ctx.closePath();
  const hullGrad = ctx.createLinearGradient(0, 148, 0, 200);
  hullGrad.addColorStop(0, mainLight);
  hullGrad.addColorStop(0.55, mainMid);
  hullGrad.addColorStop(1, mainDark);
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Angular side-skirt mudguard strip (Secondary color)
  ctx.beginPath();
  ctx.moveTo(108, 184);
  ctx.lineTo(412, 184);
  ctx.lineTo(396, 204);
  ctx.lineTo(120, 204);
  ctx.closePath();
  ctx.fillStyle = secMid;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Diagonal speed-vent accent panels on chassis
  ctx.fillStyle = secDark;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i++) {
    const vx = 148 + i * 22;
    ctx.beginPath();
    ctx.moveTo(vx, 162);
    ctx.lineTo(vx + 12, 162);
    ctx.lineTo(vx + 6, 176);
    ctx.lineTo(vx - 6, 176);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Angled front reactive armor wedge
  ctx.beginPath();
  ctx.moveTo(334, 156);
  ctx.lineTo(408, 173);
  ctx.lineTo(398, 182);
  ctx.lineTo(328, 166);
  ctx.closePath();
  ctx.fillStyle = secLight;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // 4. Swept-back stealth-angled artillery turret
  ctx.beginPath();
  ctx.moveTo(166, 152);
  ctx.lineTo(186, 104);
  ctx.lineTo(294, 98);
  ctx.lineTo(332, 122);
  ctx.lineTo(318, 152);
  ctx.closePath();
  const turGrad = ctx.createLinearGradient(0, 96, 0, 154);
  turGrad.addColorStop(0, mainLight);
  turGrad.addColorStop(0.48, mainMid);
  turGrad.addColorStop(1, mainDark);
  ctx.fillStyle = turGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Secondary-colored angled cheek plate on turret
  ctx.beginPath();
  ctx.moveTo(192, 118);
  ctx.lineTo(272, 114);
  ctx.lineTo(264, 144);
  ctx.lineTo(180, 144);
  ctx.closePath();
  ctx.fillStyle = secMid;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Low-profile radar/rangefinder fin on turret roof
  ctx.beginPath();
  ctx.moveTo(212, 102);
  ctx.lineTo(202, 86);
  ctx.lineTo(240, 86);
  ctx.lineTo(250, 100);
  ctx.closePath();
  ctx.fillStyle = secLight;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = outline;
  ctx.stroke();

  // Glowing optic sensor strip
  ctx.fillStyle = '#8ef2ff';
  ctx.fillRect(262, 104, 24, 6);
  ctx.lineWidth = 2;
  ctx.strokeStyle = outline;
  ctx.strokeRect(262, 104, 24, 6);

  // Cylindrical gun mantlet at turretPivot (298, 126)
  ctx.beginPath();
  ctx.arc(298, 126, 15, 0, Math.PI * 2);
  ctx.fillStyle = secDark;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = outline;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(298, 126, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = secLight;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle grime & rivets
  ctx.fillStyle = 'rgba(115, 62, 30, 0.25)';
  ctx.fillRect(240, 186, 26, 10);
  drawRivets(ctx, [
    [198, 112], [244, 108], [286, 108],
    [136, 193], [192, 193], [268, 193], [344, 193], [386, 193],
  ]);
}

/**
 * Renders any of the 4 tank models onto a 512x256 canvas with main & secondary colors.
 */
export function renderCustomizedTankCanvas(
  ctx: CanvasRenderingContext2D,
  custom: Pick<TankCustomization, 'tankModel' | 'mainColor' | 'secondaryColor'>,
  spriteSources?: {
    vanguard?: HTMLImageElement | HTMLCanvasElement | null;
    ironclad?: HTMLImageElement | HTMLCanvasElement | null;
    bastion?: HTMLImageElement | HTMLCanvasElement | null;
    viper?: HTMLImageElement | HTMLCanvasElement | null;
  },
): void {
  const src = spriteSources?.[custom.tankModel];
  if (src) {
    renderSpriteTankHull(ctx, src, custom.tankModel, custom.mainColor, custom.secondaryColor);
    return;
  }
  // Graceful procedural fallback if sprite image hasn't loaded yet
  if (custom.tankModel === 'viper') {
    renderViperTankHull(ctx, custom.mainColor, custom.secondaryColor);
  } else {
    renderBastionTankHull(ctx, custom.mainColor, custom.secondaryColor);
  }
}

/**
 * Applies the warm upper-turret rim lighting pass (identical to BattleScene's baked rim light).
 */
export function applyTurretRimLighting(ctx: CanvasRenderingContext2D, model: TankModelId): void {
  const spec = TANK_MODEL_SPECS[model];
  const img = ctx.getImageData(0, 0, 512, 256);
  const data = img.data;
  const hr = 255;
  const hg = 224;
  const hb = 170;

  for (let x = spec.rimXMin; x <= spec.rimXMax; x++) {
    let topY = -1;
    for (let y = 40; y <= spec.rimYMax; y++) {
      if (data[(y * 512 + x) * 4 + 3] > 140) {
        topY = y;
        break;
      }
    }
    if (topY === -1) continue;

    const edgeTaper = Math.max(0.25, Math.min(1, Math.min(x - spec.rimXMin, spec.rimXMax - x) / 14));
    for (let dy = 3; dy <= 8; dy++) {
      const py = topY + dy;
      if (py >= 256) break;
      const p = (py * 512 + x) * 4;
      if (data[p + 3] < 140) continue;
      const fade = dy <= 6 ? 0.68 : 0.38;
      const blend = fade * edgeTaper;
      data[p] = Math.round(data[p] * (1 - blend) + hr * blend);
      data[p + 1] = Math.round(data[p + 1] * (1 - blend) + hg * blend);
      data[p + 2] = Math.round(data[p + 2] * (1 - blend) + hb * blend);
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Recolors shell_he.png's glowing nose band (and collar accent) to the player's chosen shellColor.
 */
export function renderCustomizedShellCanvas(
  ctx: CanvasRenderingContext2D,
  srcImg: HTMLImageElement | HTMLCanvasElement,
  shellColor: string,
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(srcImg, 0, 0, w, h);

  if (shellColor.toLowerCase() === DEFAULT_CUSTOMIZATION.shellColor) {
    return;
  }

  const targetRgb = hexToRgb(shellColor);
  const [targetH, targetS, targetL] = rgbToHsl(targetRgb.r, targetRgb.g, targetRgb.b);

  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = data[idx + 3];
      if (a < 20) continue;

      const nx = x / w;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Vivid golden-amber warhead band (nx ~0.62..0.80)
      if (nx >= 0.62 && nx <= 0.8 && r > 130 && g > 65 && r > b * 1.65) {
        const [, , l] = rgbToHsl(r, g, b);
        const lFactor = l / 0.52;
        const outL = Math.max(0.18, Math.min(0.92, targetL * (0.4 + 0.6 * lFactor)));
        const out = hslToRgb(targetH, Math.min(1, targetS * 1.05), outL);
        data[idx] = out.r;
        data[idx + 1] = out.g;
        data[idx + 2] = out.b;
      } else if (nx >= 0.12 && nx <= 0.24 && r > 105 && g > 62 && r > b * 1.35) {
        // Subtle accent tint on the copper driving band near rear
        const mix = 0.45;
        data[idx] = Math.round(r * (1 - mix) + targetRgb.r * mix);
        data[idx + 1] = Math.round(g * (1 - mix) + targetRgb.g * mix);
        data[idx + 2] = Math.round(b * (1 - mix) + targetRgb.b * mix);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}
