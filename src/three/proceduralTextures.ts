import * as THREE from 'three';
import type {
  FabricFinishId,
  MetalFinishId,
  RoomFloorId,
  StoneFinishId,
  WoodFinishId,
} from '../types';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w = 512, h = 512): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, anisotropy);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface MaterialLibrary {
  wood: Record<WoodFinishId, THREE.MeshStandardMaterial>;
  fabric: Record<FabricFinishId, THREE.MeshPhysicalMaterial>;
  metal: Record<MetalFinishId, THREE.MeshPhysicalMaterial>;
  stone: Record<StoneFinishId, THREE.MeshPhysicalMaterial>;
  floors: Record<RoomFloorId, THREE.MeshStandardMaterial>;
  linenWhite: THREE.MeshPhysicalMaterial;
  matteShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function buildWoodMaterial(
  baseHex: string,
  grainHex: string,
  highlightHex: string,
  seed: number,
  roughness: number,
  anisotropy: number,
  textures: THREE.Texture[],
): THREE.MeshStandardMaterial {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(512, 512);
  const rand = seededRand(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Subtle plank bands
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, 0, 128, 512);
  }

  // Organic wood grain curves
  for (let i = 0; i < 190; i++) {
    const yBase = rand() * 512;
    const amp = 2 + rand() * 7;
    const freq = 0.008 + rand() * 0.015;
    const phase = rand() * Math.PI * 2;
    const isLight = rand() > 0.72;
    ctx.strokeStyle = isLight ? highlightHex : grainHex;
    ctx.globalAlpha = 0.12 + rand() * 0.24;
    ctx.lineWidth = 0.8 + rand() * 2.2;

    bCtx.strokeStyle = isLight ? '#989898' : '#646464';
    bCtx.globalAlpha = 0.25;
    bCtx.lineWidth = ctx.lineWidth;

    ctx.beginPath();
    bCtx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const y = yBase + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.4) * 2.5;
      if (x === 0) {
        ctx.moveTo(x, y);
        bCtx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
    }
    ctx.stroke();
    bCtx.stroke();
  }

  // Fine pore ticks
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = grainHex;
  for (let i = 0; i < 900; i++) {
    ctx.fillRect(rand() * 512, rand() * 512, 3 + rand() * 8, 1);
  }
  ctx.globalAlpha = 1;

  const map = finalizeTexture(canvas, anisotropy, true, 1.5, 1.5);
  const bumpMap = finalizeTexture(bumpCanvas, anisotropy, false, 1.5, 1.5);
  textures.push(map, bumpMap);

  return new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.004,
    roughness,
    metalness: 0.04,
    envMapIntensity: 0.85,
  });
}

function buildFabricMaterial(
  baseHex: string,
  altHex: string,
  seed: number,
  style: 'boucle' | 'linen' | 'velvet' | 'leather' | 'weave',
  anisotropy: number,
  textures: THREE.Texture[],
): THREE.MeshPhysicalMaterial {
  const { canvas, ctx } = makeCanvas(512, 512);
  const { canvas: bumpCanvas, ctx: bCtx } = makeCanvas(512, 512);
  const rand = seededRand(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  if (style === 'boucle') {
    // Looped nubby wool texture
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 1.2 + rand() * 2.4;
      ctx.fillStyle = rand() > 0.48 ? altHex : 'rgba(255,255,255,0.34)';
      ctx.globalAlpha = 0.25 + rand() * 0.35;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = rand() > 0.5 ? '#c0c0c0' : '#4a4a4a';
      bCtx.globalAlpha = 0.32;
      bCtx.beginPath();
      bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (style === 'leather') {
    // Tumbled subtle aniline grain & soft patina mottling
    for (let i = 0; i < 240; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 16 + rand() * 38;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, altHex);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.09;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#3B1E0D';
    for (let i = 0; i < 1600; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 14, y + (rand() - 0.5) * 14);
      ctx.stroke();

      bCtx.strokeStyle = rand() > 0.5 ? '#969696' : '#6b6b6b';
      bCtx.globalAlpha = 0.25;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + (rand() - 0.5) * 10, y + (rand() - 0.5) * 10);
      bCtx.stroke();
    }
  } else {
    // Crisp linen / weave / velvet crosshatch
    const step = style === 'velvet' ? 4 : 6;
    for (let y = 0; y < 512; y += step) {
      ctx.fillStyle = altHex;
      ctx.globalAlpha = style === 'velvet' ? 0.06 : 0.14;
      ctx.fillRect(0, y, 512, 2);
      bCtx.fillStyle = '#999999';
      bCtx.globalAlpha = 0.2;
      bCtx.fillRect(0, y, 512, 2);
    }
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = x % (step * 2) === 0 ? 'rgba(255,255,255,0.08)' : altHex;
      ctx.globalAlpha = style === 'velvet' ? 0.07 : 0.13;
      ctx.fillRect(x, 0, 2, 512);
      bCtx.fillStyle = '#6b6b6b';
      bCtx.globalAlpha = 0.18;
      bCtx.fillRect(x, 0, 2, 512);
    }
  }
  ctx.globalAlpha = 1;

  const rep = style === 'leather' ? 1.5 : 3;
  const map = finalizeTexture(canvas, anisotropy, true, rep, rep);
  const bumpMap = finalizeTexture(bumpCanvas, anisotropy, false, rep, rep);
  textures.push(map, bumpMap);

  const isLeather = style === 'leather';
  return new THREE.MeshPhysicalMaterial({
    map,
    bumpMap,
    bumpScale: style === 'boucle' ? 0.014 : isLeather ? 0.005 : 0.008,
    roughness: isLeather ? 0.42 : style === 'velvet' ? 0.88 : 0.92,
    metalness: 0.0,
    sheen: isLeather ? 0.1 : style === 'velvet' ? 0.9 : 0.45,
    sheenRoughness: style === 'velvet' ? 0.45 : 0.78,
    sheenColor: new THREE.Color(style === 'velvet' ? '#6D9488' : baseHex).lerp(
      new THREE.Color('#ffffff'),
      0.28,
    ),
    clearcoat: isLeather ? 0.14 : 0,
    clearcoatRoughness: 0.55,
    envMapIntensity: isLeather ? 0.9 : 0.65,
  });
}

function buildStoneMaterial(
  baseHex: string,
  veinHex: string,
  accentHex: string,
  seed: number,
  isTravertine: boolean,
  anisotropy: number,
  textures: THREE.Texture[],
): THREE.MeshPhysicalMaterial {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rand = seededRand(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (isTravertine) {
    // Horizontal layered limestone strata
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = rand() > 0.45 ? veinHex : accentHex;
      ctx.globalAlpha = 0.08 + rand() * 0.18;
      ctx.fillRect(0, y, 512, 1 + rand() * 3);
    }
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = veinHex;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(rand() * 512, rand() * 512, 6 + rand() * 18, 1 + rand() * 2);
    }
  } else {
    // Organic diagonal marble veining
    for (let v = 0; v < 26; v++) {
      let x = rand() * 512;
      let y = rand() * 512;
      ctx.strokeStyle = v % 3 === 0 ? accentHex : veinHex;
      ctx.lineWidth = 0.7 + rand() * 2.8;
      ctx.globalAlpha = 0.16 + rand() * 0.34;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 18; s++) {
        x += 22 + rand() * 20;
        y += (rand() - 0.32) * 32;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  const map = finalizeTexture(canvas, anisotropy, true, 1, 1);
  textures.push(map);

  return new THREE.MeshPhysicalMaterial({
    map,
    roughness: isTravertine ? 0.56 : 0.26,
    metalness: 0.0,
    clearcoat: isTravertine ? 0.15 : 0.42,
    clearcoatRoughness: isTravertine ? 0.5 : 0.22,
    envMapIntensity: isTravertine ? 0.75 : 1.05,
  });
}

function buildBrushedMetalMaterial(
  hex: string,
  roughness: number,
  metalness: number,
  anisotropy: number,
  textures: THREE.Texture[],
): THREE.MeshPhysicalMaterial {
  const { canvas, ctx } = makeCanvas(256, 256);
  const rand = seededRand(901);
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, rand() * 256, 256, 1);
  }
  const map = finalizeTexture(canvas, anisotropy, true, 1, 1);
  textures.push(map);

  return new THREE.MeshPhysicalMaterial({
    map,
    roughness,
    metalness,
    anisotropy: 0.65,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: 1.25,
  });
}

function buildFloorMaterial(
  id: RoomFloorId,
  anisotropy: number,
  textures: THREE.Texture[],
): THREE.MeshStandardMaterial {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rand = seededRand(
    id === 'herringbone-oak' ? 11 : id === 'italian-marble' ? 22 : id === 'microcement' ? 33 : 44,
  );

  if (id === 'herringbone-oak') {
    ctx.fillStyle = '#B7976D';
    ctx.fillRect(0, 0, 512, 512);
    const pw = 64;
    const ph = 128;
    for (let row = -1; row < 10; row++) {
      for (let col = -1; col < 10; col++) {
        const tone = Math.floor(rand() * 24) - 12;
        ctx.fillStyle = `rgb(${182 + tone}, ${148 + tone}, ${106 + tone})`;
        ctx.fillRect(col * pw + (row % 2 === 0 ? 0 : pw / 2), row * (ph / 2), pw - 2, ph / 2 - 2);
      }
    }
  } else if (id === 'italian-marble') {
    ctx.fillStyle = '#E5E3DD';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#CFCBC3';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    for (let v = 0; v < 22; v++) {
      ctx.strokeStyle = '#B8B4AC';
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 1.2 + rand() * 1.5;
      let x = rand() * 512;
      let y = rand() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 10; s++) {
        x += (rand() - 0.3) * 50;
        y += (rand() - 0.3) * 50;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (id === 'microcement') {
    ctx.fillStyle = '#C6C5BF';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 18 + rand() * 44;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // dark slate
    ctx.fillStyle = '#404347';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#2F3235';
    ctx.lineWidth = 3;
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 512; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  }

  const map = finalizeTexture(canvas, anisotropy, true, 3, 3);
  textures.push(map);

  return new THREE.MeshStandardMaterial({
    map,
    roughness: id === 'italian-marble' ? 0.28 : id === 'herringbone-oak' ? 0.56 : 0.72,
    metalness: id === 'dark-slate' ? 0.08 : 0.02,
    envMapIntensity: id === 'italian-marble' ? 0.85 : 0.5,
  });
}

export function createMaterialLibrary(renderer: THREE.WebGLRenderer): MaterialLibrary {
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const textures: THREE.Texture[] = [];

  const wood: Record<WoodFinishId, THREE.MeshStandardMaterial> = {
    walnut: buildWoodMaterial('#5B3F2C', '#332014', '#79563C', 101, 0.58, anisotropy, textures),
    teak: buildWoodMaterial('#8F5C30', '#583416', '#B27A48', 202, 0.52, anisotropy, textures),
    'smoked-oak': buildWoodMaterial('#3F352E', '#221B17', '#5A4D44', 303, 0.64, anisotropy, textures),
    'natural-ash': buildWoodMaterial('#C9B294', '#A28B6D', '#DFCCB2', 404, 0.62, anisotropy, textures),
  };

  const fabric: Record<FabricFinishId, THREE.MeshPhysicalMaterial> = {
    'ivory-boucle': buildFabricMaterial('#E8E2D6', '#CFC7B8', 501, 'boucle', anisotropy, textures),
    'oat-linen': buildFabricMaterial('#C9C0AA', '#ADA28B', 502, 'linen', anisotropy, textures),
    'forest-velvet': buildFabricMaterial('#294A41', '#1D352E', 503, 'velvet', anisotropy, textures),
    'cognac-leather': buildFabricMaterial('#925532', '#643419', 504, 'leather', anisotropy, textures),
    'slate-weave': buildFabricMaterial('#5F666C', '#464C52', 505, 'weave', anisotropy, textures),
  };

  const metal: Record<MetalFinishId, THREE.MeshPhysicalMaterial> = {
    'brushed-brass': buildBrushedMetalMaterial('#B99858', 0.24, 0.92, anisotropy, textures),
    'matte-black': buildBrushedMetalMaterial('#262728', 0.42, 0.8, anisotropy, textures),
    'antique-bronze': buildBrushedMetalMaterial('#6A553E', 0.34, 0.88, anisotropy, textures),
  };

  const stone: Record<StoneFinishId, THREE.MeshPhysicalMaterial> = {
    'carrara-marble': buildStoneMaterial('#EAEAE6', '#BEBDB8', '#9D9C98', 701, false, anisotropy, textures),
    'warm-travertine': buildStoneMaterial('#D5C8B3', '#B6A68C', '#E4DAC8', 702, true, anisotropy, textures),
    'nero-marquina': buildStoneMaterial('#2A2B2E', '#D0CEC9', '#5A5B5F', 703, false, anisotropy, textures),
  };

  const floors: Record<RoomFloorId, THREE.MeshStandardMaterial> = {
    'herringbone-oak': buildFloorMaterial('herringbone-oak', anisotropy, textures),
    'italian-marble': buildFloorMaterial('italian-marble', anisotropy, textures),
    microcement: buildFloorMaterial('microcement', anisotropy, textures),
    'dark-slate': buildFloorMaterial('dark-slate', anisotropy, textures),
  };

  const linenWhite = buildFabricMaterial('#EFECE6', '#DCD7CD', 888, 'linen', anisotropy, textures);
  linenWhite.roughness = 0.92;

  // Soft contact shadow texture
  const { canvas: sc, ctx: sCtx } = makeCanvas(256, 256);
  const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(18, 18, 16, 0.38)');
  grad.addColorStop(0.55, 'rgba(18, 18, 16, 0.14)');
  grad.addColorStop(1, 'rgba(18, 18, 16, 0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);
  const shadowTex = finalizeTexture(sc, anisotropy, true, 1, 1);
  textures.push(shadowTex);

  const matteShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });

  const dispose = () => {
    textures.forEach((t) => t.dispose());
    Object.values(wood).forEach((m) => m.dispose());
    Object.values(fabric).forEach((m) => m.dispose());
    Object.values(metal).forEach((m) => m.dispose());
    Object.values(stone).forEach((m) => m.dispose());
    Object.values(floors).forEach((m) => m.dispose());
    linenWhite.dispose();
    matteShadowMat.dispose();
  };

  return { wood, fabric, metal, stone, floors, linenWhite, matteShadowMat, dispose };
}
