import { ShellType } from './types';

export interface WeaponSpec {
  id: ShellType;
  keyHint: string;
  name: string;
  shortTag: string;
  subtitle: string;
  textureKey: string;
  colorHex: string;
  colorNum: number;
  spriteScale: number;
  speedMultiplier: number;
  gravityScale: number;
  windFactor: number;
  craterRadius: number;
  directDamage: number;
  directRadius: number;
  splashMaxRange: number;
  minSplashDamage: number;
  maxSplashDamage: number;
  containerMaxRange: number;
  containerDirectDmg: number;
  containerNearDmg: number;
  containerEdgeDmg: number;
  penetrationBudget: number;
  boreRadius: number;
  bombletCount: number;
}

export const WEAPON_ORDER: ShellType[] = ['he', 'scatter', 'ap', 'acid', 'flare'];

export const WEAPONS: Record<ShellType, WeaponSpec> = {
  he: {
    id: 'he',
    keyHint: '1',
    name: 'EXPLOSIVE',
    shortTag: 'HE',
    subtitle: 'LARGE CRATER',
    textureKey: 'shell-he',
    colorHex: '#f6b94e',
    colorNum: 0xf6b94e,
    spriteScale: 0.145,
    speedMultiplier: 1.0,
    gravityScale: 1.0,
    windFactor: 1.0,
    craterRadius: 64,
    directDamage: 36,
    directRadius: 32,
    splashMaxRange: 96,
    minSplashDamage: 10,
    maxSplashDamage: 30,
    containerMaxRange: 84,
    containerDirectDmg: 60,
    containerNearDmg: 38,
    containerEdgeDmg: 16,
    penetrationBudget: 0,
    boreRadius: 0,
    bombletCount: 0,
  },
  scatter: {
    id: 'scatter',
    keyHint: '2',
    name: 'SCATTER',
    shortTag: 'SCT',
    subtitle: '5x AIRBURST',
    textureKey: 'shell-scatter',
    colorHex: '#ff7b47',
    colorNum: 0xff7b47,
    spriteScale: 0.145,
    speedMultiplier: 0.98,
    gravityScale: 1.0,
    windFactor: 1.0,
    craterRadius: 30,
    directDamage: 14,
    directRadius: 24,
    splashMaxRange: 48,
    minSplashDamage: 5,
    maxSplashDamage: 11,
    containerMaxRange: 48,
    containerDirectDmg: 28,
    containerNearDmg: 20,
    containerEdgeDmg: 10,
    penetrationBudget: 0,
    boreRadius: 0,
    bombletCount: 5,
  },
  ap: {
    id: 'ap',
    keyHint: '3',
    name: 'PIERCING',
    shortTag: 'AP',
    subtitle: 'WALL BORE',
    textureKey: 'shell-ap',
    colorHex: '#58d5ff',
    colorNum: 0x58d5ff,
    spriteScale: 0.165,
    speedMultiplier: 1.38,
    gravityScale: 0.78,
    windFactor: 0.35,
    craterRadius: 28,
    directDamage: 52,
    directRadius: 30,
    splashMaxRange: 46,
    minSplashDamage: 8,
    maxSplashDamage: 18,
    containerMaxRange: 38,
    containerDirectDmg: 58,
    containerNearDmg: 24,
    containerEdgeDmg: 10,
    penetrationBudget: 168,
    boreRadius: 17,
    bombletCount: 0,
  },
  acid: {
    id: 'acid',
    keyHint: '4',
    name: 'ACID',
    shortTag: 'ACD',
    subtitle: 'MELT SPLASH',
    textureKey: 'shell-acid',
    colorHex: '#7dff4a',
    colorNum: 0x7dff4a,
    spriteScale: 0.15,
    speedMultiplier: 1.0,
    gravityScale: 1.0,
    windFactor: 1.0,
    craterRadius: 20,
    directDamage: 26,
    directRadius: 24,
    splashMaxRange: 115,
    minSplashDamage: 12,
    maxSplashDamage: 26,
    containerMaxRange: 105,
    containerDirectDmg: 42,
    containerNearDmg: 32,
    containerEdgeDmg: 18,
    penetrationBudget: 0,
    boreRadius: 0,
    bombletCount: 0,
  },
  flare: {
    id: 'flare',
    keyHint: '5',
    name: 'FLARE',
    shortTag: 'FLR',
    subtitle: '4-RND LIGHT',
    textureKey: 'shell-flare',
    colorHex: '#ff4242',
    colorNum: 0xff4242,
    spriteScale: 0.105,
    speedMultiplier: 0.9,
    gravityScale: 0.56,
    windFactor: 2.65,
    craterRadius: 0,
    directDamage: 0,
    directRadius: 0,
    splashMaxRange: 0,
    minSplashDamage: 0,
    maxSplashDamage: 0,
    containerMaxRange: 0,
    containerDirectDmg: 0,
    containerNearDmg: 0,
    containerEdgeDmg: 0,
    penetrationBudget: 0,
    boreRadius: 0,
    bombletCount: 0,
  },
};
