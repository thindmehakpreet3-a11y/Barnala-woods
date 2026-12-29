import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {
  FurnitureDimensions,
  FurnitureId,
  ProductConfiguration,
} from '../types';
import { cmToFeetInches } from '../data/catalog';
import type { MaterialLibrary } from './proceduralTextures';

type FinishSlot = 'wood' | 'fabric' | 'metal' | 'stone' | 'linen';

function tagPart(
  mesh: THREE.Mesh,
  slot: FinishSlot,
  explode: [number, number, number] = [0, 0, 0],
): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.finishSlot = slot;
  mesh.userData.basePos = mesh.position.clone();
  mesh.userData.explodeOffset = new THREE.Vector3(explode[0], explode[1], explode[2]);
  return mesh;
}

function makeTaperedLeg(
  height: number,
  topR: number,
  botR: number,
  mat: THREE.Material,
): THREE.Mesh {
  const pts = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(botR, 0),
    new THREE.Vector2(topR, height),
    new THREE.Vector2(0.0001, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}

function buildDeccanSofa(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const fMat = mats.fabric[cfg.fabric];
  const mMat = mats.metal[cfg.metal];

  // 4 tapered metal stiletto legs (0..0.16)
  const legPos: Array<[number, number]> = [
    [-1.06, -0.37],
    [1.06, -0.37],
    [-1.06, 0.37],
    [1.06, 0.37],
  ];
  legPos.forEach(([x, z]) => {
    const leg = makeTaperedLeg(0.165, 0.022, 0.012, mMat);
    leg.position.set(x, 0, z);
    g.add(tagPart(leg, 'metal', [x * 0.14, -0.18, z * 0.18]));

    const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 16), mMat);
    footPad.position.set(x, 0.004, z);
    g.add(tagPart(footPad, 'metal', [x * 0.14, -0.22, z * 0.18]));
  });

  // Solid hardwood plinth base rail (y: 0.16..0.24)
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.32, 0.085, 0.92, 4, 0.014), wMat);
  plinth.position.set(0, 0.205, 0);
  g.add(tagPart(plinth, 'wood', [0, -0.02, 0]));

  // Subtle side timber cheek panels flanking arms
  [-1.145, 1.145].forEach((x) => {
    const cheek = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.42, 0.90, 4, 0.01), wMat);
    cheek.position.set(x, 0.415, 0);
    g.add(tagPart(cheek, 'wood', [Math.sign(x) * 0.32, 0.04, 0]));
  });

  // Upholstered backrest shell (y: 0.24..0.72)
  const backShell = new THREE.Mesh(new RoundedBoxGeometry(2.26, 0.48, 0.16, 4, 0.038), fMat);
  backShell.position.set(0, 0.48, -0.37);
  g.add(tagPart(backShell, 'fabric', [0, 0.14, -0.32]));

  // Sculpted wide armrests
  [-1.02, 1.02].forEach((x) => {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.37, 0.88, 5, 0.045), fMat);
    arm.position.set(x, 0.43, 0.0);
    g.add(tagPart(arm, 'fabric', [Math.sign(x) * 0.2, 0.14, 0]));
  });

  // Three plush seat cushions
  [-0.62, 0, 0.62].forEach((x) => {
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.61, 0.165, 0.72, 5, 0.042), fMat);
    seat.position.set(x, 0.328, 0.085);
    g.add(tagPart(seat, 'fabric', [x * 0.08, 0.26, 0.14]));
  });

  // Three angled back cushions
  [-0.62, 0, 0.62].forEach((x) => {
    const bc = new THREE.Mesh(new RoundedBoxGeometry(0.60, 0.36, 0.17, 5, 0.048), fMat);
    bc.position.set(x, 0.56, -0.21);
    bc.rotation.x = -0.14;
    g.add(tagPart(bc, 'fabric', [x * 0.08, 0.42, -0.16]));
  });

  // Accent lumbar throw pillows
  [-0.74, 0.74].forEach((x) => {
    const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.24, 0.095, 5, 0.036), fMat);
    pillow.position.set(x, 0.50, -0.05);
    pillow.rotation.set(-0.22, Math.sign(x) * -0.28, Math.sign(x) * 0.08);
    g.add(tagPart(pillow, 'fabric', [x * 0.22, 0.56, 0.18]));
  });

  return g;
}

function buildMalabarChair(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const fMat = mats.fabric[cfg.fabric];
  const mMat = mats.metal[cfg.metal];

  // Left and right frame assemblies
  [-0.33, 0.33].forEach((x) => {
    const side = Math.sign(x);
    // Front leg
    const fLeg = makeTaperedLeg(0.56, 0.024, 0.017, wMat);
    fLeg.position.set(x, 0, 0.29);
    g.add(tagPart(fLeg, 'wood', [side * 0.24, -0.05, 0.12]));

    // Brass ferrule tip front
    const fCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0172, 0.055, 18), mMat);
    fCap.position.set(x, 0.028, 0.29);
    g.add(tagPart(fCap, 'metal', [side * 0.24, -0.16, 0.12]));

    // Rear angled leg
    const bLeg = makeTaperedLeg(0.72, 0.023, 0.016, wMat);
    bLeg.position.set(x, 0, -0.29);
    bLeg.rotation.x = 0.16;
    g.add(tagPart(bLeg, 'wood', [side * 0.24, -0.05, -0.14]));

    // Brass ferrule tip rear
    const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.0165, 0.052, 18), mMat);
    bCap.position.set(x, 0.026, -0.285);
    bCap.rotation.x = 0.16;
    g.add(tagPart(bCap, 'metal', [side * 0.24, -0.16, -0.14]));

    // Sculpted curved armrest using TubeGeometry
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, 0.56, 0.31),
      new THREE.Vector3(x, 0.575, 0.14),
      new THREE.Vector3(x, 0.545, -0.08),
      new THREE.Vector3(x, 0.565, -0.24),
    ]);
    const armGeo = new THREE.TubeGeometry(armCurve, 22, 0.024, 14, false);
    const arm = new THREE.Mesh(armGeo, wMat);
    g.add(tagPart(arm, 'wood', [side * 0.28, 0.16, 0]));

    // Side stretcher rail
    const rail = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.052, 0.60, 3, 0.008), wMat);
    rail.position.set(x, 0.27, 0.01);
    rail.rotation.x = -0.08;
    g.add(tagPart(rail, 'wood', [side * 0.22, -0.02, 0]));
  });

  // Cross stretchers
  [0.24, -0.20].forEach((z) => {
    const cross = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.048, 0.036, 3, 0.008), wMat);
    cross.position.set(0, z > 0 ? 0.285 : 0.245, z);
    g.add(tagPart(cross, 'wood', [0, -0.08, z * 0.2]));
  });

  // Timber seat deck slab
  const deck = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.032, 0.56, 3, 0.008), wMat);
  deck.position.set(0, 0.295, 0.015);
  deck.rotation.x = -0.08;
  g.add(tagPart(deck, 'wood', [0, 0.04, 0]));

  // Thick tailored seat cushion
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.63, 0.13, 0.58, 5, 0.036), fMat);
  seat.position.set(0, 0.37, 0.035);
  seat.rotation.x = -0.08;
  g.add(tagPart(seat, 'fabric', [0, 0.25, 0.14]));

  // Reclined plush backrest cushion
  const back = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.50, 0.125, 5, 0.038), fMat);
  back.position.set(0, 0.62, -0.23);
  back.rotation.x = -0.26;
  g.add(tagPart(back, 'fabric', [0, 0.36, -0.22]));

  // Rear structural wood slat backing
  const slat = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.06, 0.03, 3, 0.008), wMat);
  slat.position.set(0, 0.68, -0.285);
  slat.rotation.x = -0.26;
  g.add(tagPart(slat, 'wood', [0, 0.22, -0.34]));

  return g;
}

function buildSahyadriTable(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const mMat = mats.metal[cfg.metal];

  // Solid chamfered tabletop built with beveled ExtrudeGeometry
  const topW = 2.2;
  const topD = 0.98;
  const shape = new THREE.Shape();
  const r = 0.04;
  shape.moveTo(-topW / 2 + r, -topD / 2);
  shape.lineTo(topW / 2 - r, -topD / 2);
  shape.quadraticCurveTo(topW / 2, -topD / 2, topW / 2, -topD / 2 + r);
  shape.lineTo(topW / 2, topD / 2 - r);
  shape.quadraticCurveTo(topW / 2, topD / 2, topW / 2 - r, topD / 2);
  shape.lineTo(-topW / 2 + r, topD / 2);
  shape.quadraticCurveTo(-topW / 2, topD / 2, -topW / 2, topD / 2 - r);
  shape.lineTo(-topW / 2, -topD / 2 + r);
  shape.quadraticCurveTo(-topW / 2, -topD / 2, -topW / 2 + r, -topD / 2);

  const slabGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  slabGeo.rotateX(Math.PI / 2);
  const slab = new THREE.Mesh(slabGeo, wMat);
  slab.position.set(0, 0.742, 0);
  g.add(tagPart(slab, 'wood', [0, 0.34, 0]));

  // Concealed anti-warp metal under-rails
  [-0.28, 0.28].forEach((z) => {
    const channel = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.022, 0.04), mMat);
    channel.position.set(0, 0.688, z);
    g.add(tagPart(channel, 'metal', [0, 0.16, z * 0.25]));
  });

  // Twin monolithic architectural trestle legs
  [-0.74, 0.74].forEach((x) => {
    const legShape = new THREE.Shape();
    legShape.moveTo(-0.34, 0);
    legShape.lineTo(0.34, 0);
    legShape.lineTo(0.28, 0.685);
    legShape.lineTo(-0.28, 0.685);
    legShape.closePath();

    const legGeo = new THREE.ExtrudeGeometry(legShape, {
      depth: 0.082,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
    });
    legGeo.translate(0, 0, -0.041);
    legGeo.rotateY(Math.PI / 2);
    const leg = new THREE.Mesh(legGeo, wMat);
    leg.position.set(x, 0.012, 0);
    g.add(tagPart(leg, 'wood', [Math.sign(x) * 0.30, -0.04, 0]));

    // Brass collar plates securing stretcher rod
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.125, 24), mMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(x, 0.26, 0);
    g.add(tagPart(collar, 'metal', [Math.sign(x) * 0.34, -0.08, 0]));

    // Brass end cap bolt
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.025, 6), mMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(x + Math.sign(x) * 0.072, 0.26, 0);
    g.add(tagPart(cap, 'metal', [Math.sign(x) * 0.52, -0.08, 0]));
  });

  // Tensioned metal stretcher rod spanning trestles
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.56, 20), mMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0.26, 0);
  g.add(tagPart(rod, 'metal', [0, -0.18, 0]));

  return g;
}

function buildAravalliCredenza(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const mMat = mats.metal[cfg.metal];
  const sMat = mats.stone[cfg.stone];

  // 4 splayed tapered wood legs with brass tips
  const legPos: Array<[number, number]> = [
    [-0.78, -0.16],
    [0.78, -0.16],
    [-0.78, 0.16],
    [0.78, 0.16],
  ];
  legPos.forEach(([x, z]) => {
    const leg = makeTaperedLeg(0.22, 0.028, 0.016, wMat);
    leg.position.set(x, 0, z);
    leg.rotation.z = Math.sign(x) * -0.12;
    leg.rotation.x = Math.sign(z) * 0.08;
    g.add(tagPart(leg, 'wood', [x * 0.16, -0.16, z * 0.25]));

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.0165, 0.055, 18), mMat);
    tip.position.set(x + Math.sign(x) * 0.02, 0.027, z + Math.sign(z) * 0.012);
    tip.rotation.z = Math.sign(x) * -0.12;
    tip.rotation.x = Math.sign(z) * 0.08;
    g.add(tagPart(tip, 'metal', [x * 0.16, -0.26, z * 0.25]));
  });

  // Underframe plinth apron
  const apron = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.036, 0.38, 3, 0.008), wMat);
  apron.position.set(0, 0.215, 0);
  g.add(tagPart(apron, 'wood', [0, -0.06, 0]));

  // Main carcass body
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.85, 0.52, 0.46, 3, 0.01), wMat);
  body.position.set(0, 0.495, -0.008);
  g.add(tagPart(body, 'wood', [0, 0.04, -0.08]));

  // Recessed stone top inlay + raised timber perimeter lip
  const marble = new THREE.Mesh(new RoundedBoxGeometry(1.81, 0.028, 0.43, 3, 0.006), sMat);
  marble.position.set(0, 0.766, 0);
  g.add(tagPart(marble, 'stone', [0, 0.32, 0]));

  // Perimeter slim rails around stone
  const railBack = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.038, 0.018), wMat);
  railBack.position.set(0, 0.77, -0.23);
  g.add(tagPart(railBack, 'wood', [0, 0.24, -0.14]));

  // Fluted vertical slats across front doors (26 slender architectural ribs)
  const slatCount = 30;
  const startX = -0.87;
  const span = 1.74;
  for (let i = 0; i < slatCount; i++) {
    const sx = startX + (span / (slatCount - 1)) * i;
    const slat = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.49, 0.024, 2, 0.008), wMat);
    slat.position.set(sx, 0.495, 0.232);
    g.add(tagPart(slat, 'wood', [0, 0.08, 0.24]));
  }

  // Minimalist vertical/horizontal metal drawer pulls
  [-0.56, 0, 0.56].forEach((x) => {
    const pull = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.014, 0.028, 2, 0.004), mMat);
    pull.position.set(x, 0.71, 0.25);
    g.add(tagPart(pull, 'metal', [0, 0.14, 0.40]));
  });
  // Extra drawer pulls on center stack
  [0.54, 0.37].forEach((y) => {
    const pull = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.014, 0.028, 2, 0.004), mMat);
    pull.position.set(0, y, 0.25);
    g.add(tagPart(pull, 'metal', [0, 0.10, 0.40]));
  });

  return g;
}

function buildVindhyaBed(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const fMat = mats.fabric[cfg.fabric];
  const mMat = mats.metal[cfg.metal];
  const lMat = mats.linenWhite;

  // Recessed shadow plinth floating base
  const recessedBase = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.115, 1.98), wMat);
  recessedBase.position.set(0, 0.058, 0.02);
  g.add(tagPart(recessedBase, 'wood', [0, -0.14, 0]));

  // Brass shadow trim reveal
  const brassStrip = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.016, 2.00), mMat);
  brassStrip.position.set(0, 0.118, 0.02);
  g.add(tagPart(brassStrip, 'metal', [0, -0.06, 0]));

  // Wide cantilevered king timber platform frame
  const platform = new THREE.Mesh(new RoundedBoxGeometry(2.04, 0.135, 2.22, 4, 0.016), wMat);
  platform.position.set(0, 0.19, 0.0);
  g.add(tagPart(platform, 'wood', [0, 0.04, 0]));

  // Headboard solid timber outer frame
  const hbFrame = new THREE.Mesh(new RoundedBoxGeometry(2.04, 0.94, 0.095, 4, 0.014), wMat);
  hbFrame.position.set(0, 0.61, -1.06);
  g.add(tagPart(hbFrame, 'wood', [0, 0.18, -0.34]));

  // Channel-tufted vertical upholstered headboard panels (11 channels)
  const channels = 11;
  const chW = 1.88 / channels;
  for (let i = 0; i < channels; i++) {
    const cx = -0.94 + chW * (i + 0.5);
    const panel = new THREE.Mesh(new RoundedBoxGeometry(chW - 0.008, 0.84, 0.085, 4, 0.028), fMat);
    panel.position.set(cx, 0.615, -0.985);
    g.add(tagPart(panel, 'fabric', [(cx) * 0.08, 0.24, -0.18]));
  }

  // Deep orthopedic mattress
  const mattress = new THREE.Mesh(new RoundedBoxGeometry(1.82, 0.22, 2.00, 5, 0.045), lMat);
  mattress.position.set(0, 0.36, 0.04);
  g.add(tagPart(mattress, 'linen', [0, 0.26, 0.05]));

  // Folded duvet top layer
  const duvet = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.11, 1.50, 5, 0.048), lMat);
  duvet.position.set(0, 0.455, 0.30);
  g.add(tagPart(duvet, 'linen', [0, 0.40, 0.16]));

  // Upholstered accent throw blanket across foot
  const throwBlanket = new THREE.Mesh(new RoundedBoxGeometry(1.90, 0.065, 0.50, 5, 0.028), fMat);
  throwBlanket.position.set(0, 0.50, 0.72);
  g.add(tagPart(throwBlanket, 'fabric', [0, 0.52, 0.32]));

  // Stacked crisp sleeping pillows
  [-0.46, 0.46].forEach((x) => {
    const pBack = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.14, 0.42, 5, 0.05), lMat);
    pBack.position.set(x, 0.55, -0.66);
    pBack.rotation.x = 0.25;
    g.add(tagPart(pBack, 'linen', [x * 0.1, 0.54, -0.05]));

    const pFront = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.12, 0.34, 5, 0.048), fMat);
    pFront.position.set(x, 0.56, -0.44);
    pFront.rotation.x = 0.18;
    g.add(tagPart(pFront, 'fabric', [x * 0.1, 0.66, 0.10]));
  });

  return g;
}

function buildKaveriCoffeeTable(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const sMat = mats.stone[cfg.stone];
  const mMat = mats.metal[cfg.metal];

  // Floor contact plinth pad
  [-0.36, 0.36].forEach((x) => {
    // Fluted cylindrical hardwood pedestal column
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.285, 28), wMat);
    core.position.set(x, 0.155, 0);
    g.add(tagPart(core, 'wood', [Math.sign(x) * 0.24, -0.08, 0]));

    // Brass base ring
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.018, 32), mMat);
    baseRing.position.set(x, 0.009, 0);
    g.add(tagPart(baseRing, 'metal', [Math.sign(x) * 0.24, -0.18, 0]));

    // Brass shadow collar under tabletop
    const topRing = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.02, 32), mMat);
    topRing.position.set(x, 0.305, 0);
    g.add(tagPart(topRing, 'metal', [Math.sign(x) * 0.24, 0.08, 0]));
  });

  // Stretcher beam connecting columns
  const beam = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.055, 0.085, 3, 0.01), wMat);
  beam.position.set(0, 0.14, 0);
  g.add(tagPart(beam, 'wood', [0, -0.12, 0]));

  // Monolithic rounded stone tabletop slab
  const shape = new THREE.Shape();
  const hw = 0.65;
  const hd = 0.38;
  const r = 0.16;
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const slabGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 4,
  });
  slabGeo.rotateX(Math.PI / 2);
  const slab = new THREE.Mesh(slabGeo, sMat);
  slab.position.set(0, 0.362, 0);
  g.add(tagPart(slab, 'stone', [0, 0.26, 0]));

  return g;
}

function buildKonkanArmchair(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const fMat = mats.fabric[cfg.fabric];
  const mMat = mats.metal[cfg.metal];

  // Splayed tapered legs
  const legPos: Array<[number, number, number, number]> = [
    [-0.22, 0.21, -0.04, 0.05],
    [0.22, 0.21, 0.04, 0.05],
    [-0.22, -0.22, -0.04, -0.10],
    [0.22, -0.22, 0.04, -0.10],
  ];
  legPos.forEach(([x, z, rz, rx]) => {
    const leg = makeTaperedLeg(0.45, 0.02, 0.014, wMat);
    leg.position.set(x, 0, z);
    leg.rotation.set(rx, 0, rz);
    g.add(tagPart(leg, 'wood', [Math.sign(x) * 0.14, -0.14, Math.sign(z) * 0.12]));

    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0145, 0.042, 14), mMat);
    ferrule.position.set(x, 0.021, z);
    g.add(tagPart(ferrule, 'metal', [Math.sign(x) * 0.14, -0.22, Math.sign(z) * 0.12]));
  });

  // Seat rail frame
  const frame = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.036, 0.45, 3, 0.008), wMat);
  frame.position.set(0, 0.435, 0);
  g.add(tagPart(frame, 'wood', [0, -0.02, 0]));

  // Upholstered dining seat pad
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.47, 0.062, 0.44, 4, 0.022), fMat);
  seat.position.set(0, 0.475, 0.01);
  g.add(tagPart(seat, 'fabric', [0, 0.18, 0.06]));

  // Rear upright posts
  [-0.21, 0.21].forEach((x) => {
    const post = makeTaperedLeg(0.35, 0.016, 0.019, wMat);
    post.position.set(x, 0.43, -0.20);
    post.rotation.x = -0.14;
    g.add(tagPart(post, 'wood', [Math.sign(x) * 0.12, 0.14, -0.18]));
  });

  // Curved wishbone backrest hoop
  const backCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.26, 0.68, 0.04),
    new THREE.Vector3(-0.24, 0.76, -0.17),
    new THREE.Vector3(0, 0.79, -0.26),
    new THREE.Vector3(0.24, 0.76, -0.17),
    new THREE.Vector3(0.26, 0.68, 0.04),
  ]);
  const rail = new THREE.Mesh(new THREE.TubeGeometry(backCurve, 28, 0.022, 12, false), wMat);
  g.add(tagPart(rail, 'wood', [0, 0.28, -0.18]));

  return g;
}

function buildNalandaBookshelf(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const mMat = mats.metal[cfg.metal];

  // Four slim vertical structural metal uprights
  const xs = [-0.58, 0.58];
  const zs = [-0.16, 0.16];
  xs.forEach((x) => {
    zs.forEach((z) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.024, 1.92, 0.024), mMat);
      post.position.set(x, 0.96, z);
      g.add(tagPart(post, 'metal', [Math.sign(x) * 0.22, 0, Math.sign(z) * 0.14]));
    });
  });

  // Rear X-bracing tension rods
  const diagLen = Math.hypot(1.16, 1.48);
  const angle = Math.atan2(1.48, 1.16);
  [-1, 1].forEach((dir) => {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, diagLen, 8), mMat);
    brace.position.set(0, 0.96, -0.16);
    brace.rotation.z = dir * (Math.PI / 2 - angle);
    g.add(tagPart(brace, 'metal', [0, 0, -0.28]));
  });

  // Five solid timber shelves + subtle bookend dividers
  const shelfHeights = [0.16, 0.56, 0.96, 1.36, 1.76];
  shelfHeights.forEach((y, i) => {
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.036, 0.34, 3, 0.006), wMat);
    shelf.position.set(0, y, 0);
    g.add(tagPart(shelf, 'wood', [0, (i - 2) * 0.09, 0.12]));

    if (i < 4) {
      const divX = i % 2 === 0 ? -0.22 : 0.26;
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.37, 0.26), mMat);
      divider.position.set(divX, y + 0.20, 0);
      g.add(tagPart(divider, 'metal', [Math.sign(divX) * 0.14, (i - 2) * 0.09, 0.24]));
    }
  });

  return g;
}

function buildJaipurTvConsole(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const sMat = mats.stone[cfg.stone];
  const mMat = mats.metal[cfg.metal];

  // Low metal sled base frame
  [-0.84, 0.84].forEach((x) => {
    const sled = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.14, 0.40, 2, 0.004), mMat);
    sled.position.set(x, 0.07, 0);
    g.add(tagPart(sled, 'metal', [Math.sign(x) * 0.16, -0.14, 0]));
  });
  const baseBeam = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.022, 0.028), mMat);
  baseBeam.position.set(0, 0.08, 0);
  g.add(tagPart(baseBeam, 'metal', [0, -0.16, 0]));

  // Outer carcass shell
  const carcass = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.32, 0.44, 3, 0.01), wMat);
  carcass.position.set(0, 0.30, -0.01);
  g.add(tagPart(carcass, 'wood', [0, 0.02, -0.10]));

  // Center recessed open AV bay visual frame
  const niche = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.04), mMat);
  niche.position.set(0, 0.30, 0.195);
  g.add(tagPart(niche, 'metal', [0, 0.04, 0.14]));

  // Fluted left & right doors
  [-0.66, 0.66].forEach((xCenter) => {
    for (let i = -5; i <= 5; i++) {
      const slat = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.29, 0.022, 2, 0.006), wMat);
      slat.position.set(xCenter + i * 0.052, 0.30, 0.218);
      g.add(tagPart(slat, 'wood', [Math.sign(xCenter) * 0.14, 0.04, 0.22]));
    }
    const pull = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.012, 0.026, 2, 0.003), mMat);
    pull.position.set(xCenter, 0.41, 0.236);
    g.add(tagPart(pull, 'metal', [Math.sign(xCenter) * 0.16, 0.06, 0.34]));
  });

  // Stone slab top inlay
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.98, 0.028, 0.43, 3, 0.006), sMat);
  top.position.set(0, 0.472, 0);
  g.add(tagPart(top, 'stone', [0, 0.26, 0]));

  return g;
}

function buildUdaipurNightstand(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const sMat = mats.stone[cfg.stone];
  const mMat = mats.metal[cfg.metal];

  // Slender tapered metal legs
  const legPos: Array<[number, number]> = [
    [-0.21, -0.16], [0.21, -0.16], [-0.21, 0.16], [0.21, 0.16],
  ];
  legPos.forEach(([x, z]) => {
    const leg = makeTaperedLeg(0.20, 0.018, 0.011, mMat);
    leg.position.set(x, 0, z);
    g.add(tagPart(leg, 'metal', [x * 0.25, -0.14, z * 0.25]));
  });

  // Main solid timber cabinet cube
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.32, 0.42, 3, 0.012), wMat);
  body.position.set(0, 0.36, 0);
  g.add(tagPart(body, 'wood', [0, 0.02, 0]));

  // Two drawer fronts + horizontal pulls
  [0.43, 0.28].forEach((y, idx) => {
    const front = new THREE.Mesh(new RoundedBoxGeometry(0.47, 0.135, 0.022, 2, 0.006), wMat);
    front.position.set(0, y, 0.214);
    g.add(tagPart(front, 'wood', [0, (idx === 0 ? 0.04 : -0.04), 0.22]));

    const pull = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.012, 0.024, 2, 0.003), mMat);
    pull.position.set(0, y + 0.02, 0.232);
    g.add(tagPart(pull, 'metal', [0, (idx === 0 ? 0.04 : -0.04), 0.36]));
  });

  // Recessed stone top inlay
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.49, 0.024, 0.39, 3, 0.005), sMat);
  top.position.set(0, 0.532, 0);
  g.add(tagPart(top, 'stone', [0, 0.24, 0]));

  return g;
}

function buildNilgiriDesk(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const fMat = mats.fabric[cfg.fabric];
  const mMat = mats.metal[cfg.metal];

  // Architectural steel A-frame trestles
  [-0.68, 0.68].forEach((x) => {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.72, 0.032), mMat);
    legF.position.set(x, 0.35, 0.25);
    legF.rotation.x = -0.09;
    g.add(tagPart(legF, 'metal', [Math.sign(x) * 0.22, -0.08, 0.14]));

    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.72, 0.032), mMat);
    legB.position.set(x, 0.35, -0.25);
    legB.rotation.x = 0.09;
    g.add(tagPart(legB, 'metal', [Math.sign(x) * 0.22, -0.08, -0.14]));

    const footBar = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, 0.56), mMat);
    footBar.position.set(x, 0.015, 0);
    g.add(tagPart(footBar, 'metal', [Math.sign(x) * 0.22, -0.16, 0]));
  });

  // Cross privacy/tension beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.03, 0.03), mMat);
  beam.position.set(0, 0.24, -0.18);
  g.add(tagPart(beam, 'metal', [0, -0.18, -0.16]));

  // Solid hardwood desktop slab
  const slab = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.042, 0.76, 4, 0.01), wMat);
  slab.position.set(0, 0.725, 0);
  g.add(tagPart(slab, 'wood', [0, 0.26, 0]));

  // Twin floating under-desk drawers
  [-0.36, 0.36].forEach((x) => {
    const drawer = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.09, 0.58, 3, 0.008), wMat);
    drawer.position.set(x, 0.655, 0.02);
    g.add(tagPart(drawer, 'wood', [Math.sign(x) * 0.14, 0.08, 0.22]));

    const pull = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.012, 0.025, 2, 0.003), mMat);
    pull.position.set(x, 0.655, 0.318);
    g.add(tagPart(pull, 'metal', [Math.sign(x) * 0.14, 0.08, 0.38]));
  });

  // Leather/upholstered inlaid desk blotter pad
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.01, 0.44, 2, 0.003), fMat);
  pad.position.set(0, 0.751, 0.06);
  g.add(tagPart(pad, 'fabric', [0, 0.42, 0.05]));

  return g;
}

function buildGodavariBench(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const fMat = mats.fabric[cfg.fabric];
  const mMat = mats.metal[cfg.metal];

  // Twin cylindrical turned timber bolster legs
  [-0.50, 0.50].forEach((x) => {
    const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.34, 28), wMat);
    bolster.position.set(x, 0.17, 0);
    g.add(tagPart(bolster, 'wood', [Math.sign(x) * 0.20, -0.10, 0]));

    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.018, 28), mMat);
    baseRing.position.set(x, 0.009, 0);
    g.add(tagPart(baseRing, 'metal', [Math.sign(x) * 0.20, -0.18, 0]));
  });

  // Brass tie stretcher rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 20), mMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0.16, 0);
  g.add(tagPart(rod, 'metal', [0, -0.16, 0]));

  // Solid timber plinth frame beneath cushion
  const deck = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.042, 0.44, 3, 0.01), wMat);
  deck.position.set(0, 0.34, 0);
  g.add(tagPart(deck, 'wood', [0, 0.04, 0]));

  // Plush tufted seat cushion
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(1.46, 0.11, 0.43, 5, 0.036), fMat);
  cushion.position.set(0, 0.415, 0);
  g.add(tagPart(cushion, 'fabric', [0, 0.26, 0]));

  return g;
}

function buildHampiBarCabinet(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const sMat = mats.stone[cfg.stone];
  const mMat = mats.metal[cfg.metal];

  // Metal sled stand
  [-0.41, 0.41].forEach((x) => {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.36, 0.028), mMat);
    legF.position.set(x, 0.18, 0.17);
    g.add(tagPart(legF, 'metal', [Math.sign(x) * 0.14, -0.16, 0.10]));
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.36, 0.028), mMat);
    legB.position.set(x, 0.18, -0.17);
    g.add(tagPart(legB, 'metal', [Math.sign(x) * 0.14, -0.16, -0.10]));
  });
  const basePlate = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.032, 0.44, 2, 0.005), mMat);
  basePlate.position.set(0, 0.36, 0);
  g.add(tagPart(basePlate, 'metal', [0, -0.06, 0]));

  // Tall solid timber cabinet carcass
  const carcass = new THREE.Mesh(new RoundedBoxGeometry(0.96, 1.08, 0.45, 3, 0.014), wMat);
  carcass.position.set(0, 0.91, -0.005);
  g.add(tagPart(carcass, 'wood', [0, 0.06, -0.12]));

  // Fluted double doors
  for (let i = 0; i < 16; i++) {
    const sx = -0.43 + i * (0.86 / 15);
    const slat = new THREE.Mesh(new RoundedBoxGeometry(0.038, 1.02, 0.022, 2, 0.007), wMat);
    slat.position.set(sx, 0.91, 0.228);
    g.add(tagPart(slat, 'wood', [Math.sign(sx || 1) * 0.12, 0.08, 0.22]));
  }

  // Twin vertical brass handles
  [-0.06, 0.06].forEach((x) => {
    const handle = new THREE.Mesh(new RoundedBoxGeometry(0.016, 0.22, 0.032, 2, 0.004), mMat);
    handle.position.set(x, 0.92, 0.252);
    g.add(tagPart(handle, 'metal', [Math.sign(x) * 0.16, 0.08, 0.38]));
  });

  // Brass crown trim & recessed stone top deck
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.024, 0.46), mMat);
  crown.position.set(0, 1.455, 0);
  g.add(tagPart(crown, 'metal', [0, 0.22, 0]));

  const stoneTop = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.022, 0.42, 3, 0.005), sMat);
  stoneTop.position.set(0, 1.472, 0);
  g.add(tagPart(stoneTop, 'stone', [0, 0.34, 0]));

  return g;
}

function buildMysoreOttoman(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const fMat = mats.fabric[cfg.fabric];
  const mMat = mats.metal[cfg.metal];

  // Spun metal pedestal base ring
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.295, 0.065, 36), mMat);
  ring.position.set(0, 0.032, 0);
  g.add(tagPart(ring, 'metal', [0, -0.14, 0]));

  // Upholstered drum body
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.29, 36), fMat);
  drum.position.set(0, 0.21, 0);
  g.add(tagPart(drum, 'fabric', [0, 0.06, 0]));

  // Domed plush top cap cushion
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.32, 0.075, 36), fMat);
  topCap.position.set(0, 0.382, 0);
  g.add(tagPart(topCap, 'fabric', [0, 0.26, 0]));

  // Brass seam pipings accent
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.318, 0.006, 12, 48), mMat);
  seam.rotation.x = Math.PI / 2;
  seam.position.set(0, 0.352, 0);
  g.add(tagPart(seam, 'metal', [0, 0.16, 0]));

  return g;
}

function buildCoromandelDresser(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const sMat = mats.stone[cfg.stone];
  const mMat = mats.metal[cfg.metal];

  // 4 flared wood legs with brass shoes
  const legPos: Array<[number, number]> = [
    [-0.66, -0.17], [0.66, -0.17], [-0.66, 0.17], [0.66, 0.17],
  ];
  legPos.forEach(([x, z]) => {
    const leg = makeTaperedLeg(0.16, 0.026, 0.017, wMat);
    leg.position.set(x, 0, z);
    g.add(tagPart(leg, 'wood', [x * 0.14, -0.14, z * 0.2]));
    const shoe = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.017, 0.044, 16), mMat);
    shoe.position.set(x, 0.022, z);
    g.add(tagPart(shoe, 'metal', [x * 0.14, -0.22, z * 0.2]));
  });

  // Main carcass chest
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.65, 0.46, 3, 0.012), wMat);
  body.position.set(0, 0.485, -0.006);
  g.add(tagPart(body, 'wood', [0, 0.02, -0.08]));

  // 6 symmetrical drawer fronts (2 cols × 3 rows) with bar pulls
  [-0.38, 0.38].forEach((cx) => {
    [0.69, 0.485, 0.28].forEach((cy, rowIdx) => {
      const front = new THREE.Mesh(new RoundedBoxGeometry(0.73, 0.185, 0.024, 2, 0.006), wMat);
      front.position.set(cx, cy, 0.232);
      g.add(tagPart(front, 'wood', [Math.sign(cx) * 0.12, (1 - rowIdx) * 0.05, 0.20]));

      const pull = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.014, 0.028, 2, 0.004), mMat);
      pull.position.set(cx, cy + 0.02, 0.252);
      g.add(tagPart(pull, 'metal', [Math.sign(cx) * 0.12, (1 - rowIdx) * 0.05, 0.34]));
    });
  });

  // Honed marble top slab
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.03, 0.48, 3, 0.006), sMat);
  top.position.set(0, 0.825, 0);
  g.add(tagPart(top, 'stone', [0, 0.28, 0]));

  return g;
}

function buildLutyensSideTable(mats: MaterialLibrary, cfg: ProductConfiguration): THREE.Group {
  const g = new THREE.Group();
  const wMat = mats.wood[cfg.wood];
  const sMat = mats.stone[cfg.stone];
  const mMat = mats.metal[cfg.metal];

  // Hourglass LatheGeometry pedestal column
  const pts = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.16, 0.06),
    new THREE.Vector2(0.078, 0.24),
    new THREE.Vector2(0.078, 0.31),
    new THREE.Vector2(0.145, 0.47),
    new THREE.Vector2(0.15, 0.50),
    new THREE.Vector2(0.0001, 0.50),
  ];
  const ped = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), wMat);
  g.add(tagPart(ped, 'wood', [0, -0.06, 0]));

  // Brass neck collar ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.032, 32), mMat);
  collar.position.set(0, 0.275, 0);
  g.add(tagPart(collar, 'metal', [0, 0.08, 0]));

  // Weighted brass foot rim
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.186, 0.016, 32), mMat);
  foot.position.set(0, 0.008, 0);
  g.add(tagPart(foot, 'metal', [0, -0.18, 0]));

  // Beveled circular marble top disk
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.222, 0.036, 40), sMat);
  top.position.set(0, 0.522, 0);
  g.add(tagPart(top, 'stone', [0, 0.28, 0]));

  return g;
}

export function buildFurnitureModel(
  id: FurnitureId,
  mats: MaterialLibrary,
  cfg: ProductConfiguration,
): THREE.Group {
  let group: THREE.Group;
  switch (id) {
    case 'deccan-sofa':
      group = buildDeccanSofa(mats, cfg);
      break;
    case 'malabar-chair':
      group = buildMalabarChair(mats, cfg);
      break;
    case 'sahyadri-table':
      group = buildSahyadriTable(mats, cfg);
      break;
    case 'aravalli-credenza':
      group = buildAravalliCredenza(mats, cfg);
      break;
    case 'vindhya-bed':
      group = buildVindhyaBed(mats, cfg);
      break;
    case 'kaveri-coffee-table':
      group = buildKaveriCoffeeTable(mats, cfg);
      break;
    case 'konkan-armchair':
      group = buildKonkanArmchair(mats, cfg);
      break;
    case 'nalanda-bookshelf':
      group = buildNalandaBookshelf(mats, cfg);
      break;
    case 'jaipur-tv-console':
      group = buildJaipurTvConsole(mats, cfg);
      break;
    case 'udaipur-nightstand':
      group = buildUdaipurNightstand(mats, cfg);
      break;
    case 'nilgiri-desk':
      group = buildNilgiriDesk(mats, cfg);
      break;
    case 'godavari-bench':
      group = buildGodavariBench(mats, cfg);
      break;
    case 'hampi-bar-cabinet':
      group = buildHampiBarCabinet(mats, cfg);
      break;
    case 'mysore-ottoman':
      group = buildMysoreOttoman(mats, cfg);
      break;
    case 'coromandel-dresser':
      group = buildCoromandelDresser(mats, cfg);
      break;
    case 'lutyens-side-table':
      group = buildLutyensSideTable(mats, cfg);
      break;
  }
  group.name = `furniture-${id}`;
  group.userData.productId = id;
  return group;
}

export function applyFinishesToModel(
  group: THREE.Group,
  mats: MaterialLibrary,
  cfg: ProductConfiguration,
): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData.finishSlot) {
      const slot = obj.userData.finishSlot as FinishSlot;
      if (slot === 'wood') obj.material = mats.wood[cfg.wood];
      else if (slot === 'fabric') obj.material = mats.fabric[cfg.fabric];
      else if (slot === 'metal') obj.material = mats.metal[cfg.metal];
      else if (slot === 'stone') obj.material = mats.stone[cfg.stone];
      else if (slot === 'linen') obj.material = mats.linenWhite;
    }
  });
}

export function applyExplodeFactor(group: THREE.Group, factor: number): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.userData.basePos && obj.userData.explodeOffset) {
      const base = obj.userData.basePos as THREE.Vector3;
      const offset = obj.userData.explodeOffset as THREE.Vector3;
      obj.position.set(
        base.x + offset.x * factor,
        base.y + offset.y * factor,
        base.z + offset.z * factor,
      );
    }
  });
}

function makeDimensionLabelSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 72;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(23, 23, 22, 0.88)';
  const r = 10;
  ctx.beginPath();
  ctx.roundRect(12, 10, canvas.width - 24, canvas.height - 20, r);
  ctx.fill();

  ctx.font = '500 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = '#F5F5F2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.76, 0.17, 1);
  sprite.renderOrder = 999;
  return sprite;
}

export function createDimensionGuides(d: FurnitureDimensions): THREE.Group {
  const group = new THREE.Group();
  const hw = d.modelWidthM / 2;
  const hd = d.modelDepthM / 2;
  const h = d.modelHeightM;
  const lineMat = new THREE.LineBasicMaterial({ color: 0x1f3a34, transparent: true, opacity: 0.78 });

  const addLine = (a: [number, number, number], b: [number, number, number]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...a),
      new THREE.Vector3(...b),
    ]);
    group.add(new THREE.Line(geo, lineMat));
  };

  // Width line (front floor edge)
  const wz = hd + 0.24;
  addLine([-hw, 0.015, wz], [hw, 0.015, wz]);
  addLine([-hw, 0.015, wz - 0.07], [-hw, 0.015, wz + 0.07]);
  addLine([hw, 0.015, wz - 0.07], [hw, 0.015, wz + 0.07]);
  const wLabel = makeDimensionLabelSprite(`${d.widthCm} cm (${cmToFeetInches(d.widthCm)})`);
  wLabel.position.set(0, 0.12, wz + 0.04);
  group.add(wLabel);

  // Depth line (right floor edge)
  const dx = hw + 0.24;
  addLine([dx, 0.015, -hd], [dx, 0.015, hd]);
  addLine([dx - 0.07, 0.015, -hd], [dx + 0.07, 0.015, -hd]);
  addLine([dx - 0.07, 0.015, hd], [dx + 0.07, 0.015, hd]);
  const dLabel = makeDimensionLabelSprite(`${d.depthCm} cm (${cmToFeetInches(d.depthCm)})`);
  dLabel.position.set(dx + 0.14, 0.12, 0);
  group.add(dLabel);

  // Height vertical line (left rear edge)
  const hx = -hw - 0.22;
  const hz = -hd;
  addLine([hx, 0.015, hz], [hx, h, hz]);
  addLine([hx - 0.06, 0.015, hz], [hx + 0.06, 0.015, hz]);
  addLine([hx - 0.06, h, hz], [hx + 0.06, h, hz]);
  const hLabel = makeDimensionLabelSprite(`${d.heightCm} cm (${cmToFeetInches(d.heightCm)})`);
  hLabel.position.set(hx - 0.12, h / 2 + 0.04, hz);
  group.add(hLabel);

  return group;
}
