import * as THREE from 'three';
import { Venue } from '../types';
import { VenueMaterialPalette } from './materials';
import {
  createChandelierGroup,
  createGardenPavilionGroup,
  createInstancedBanquetTables,
  createInstancedCocktailTables,
  createInstancedSeats,
  createRooftopBarGroup,
  createStageGroup,
  createStudioLightStandGroup,
  createTopiaryTreeGroup,
} from './models';

export type LayoutMode = 'theatre' | 'banquet' | 'cocktail';
export type LightingMood = 'daylight' | 'golden' | 'evening';
export type CameraPresetKey = 'overview' | 'focal' | 'guest' | 'plan';

export interface CameraPreset {
  key: CameraPresetKey;
  label: string;
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export interface BuiltVenueScene {
  root: THREE.Group;
  roofGroup: THREE.Group;
  layoutGroups: Record<LayoutMode, THREE.Group>;
  cameraPresets: Record<CameraPresetKey, CameraPreset>;
  defaultLayout: LayoutMode;
  applyMood: (
    mood: LightingMood,
    scene: THREE.Scene,
    keyLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    accentLights: THREE.PointLight[]
  ) => void;
  accentLights: THREE.PointLight[];
}

function buildConferenceHall(
  palette: VenueMaterialPalette
): {
  arch: THREE.Group;
  roof: THREE.Group;
  focalZ: number;
  floorYForSeat: (z: number) => number;
  defaultLayout: LayoutMode;
  accentLights: THREE.PointLight[];
} {
  const arch = new THREE.Group();
  const roof = new THREE.Group();
  const accentLights: THREE.PointLight[] = [];

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), palette.woodFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  arch.add(floor);

  // Back & side architectural walls with timber acoustic slats
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 7.6, 0.35), palette.wallPlaster);
  backWall.position.set(0, 3.8, -13.8);
  backWall.receiveShadow = true;
  arch.add(backWall);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 7.6, 28), palette.wallPlaster);
    sideWall.position.set(side * 12, 3.8, 0);
    sideWall.receiveShadow = true;
    arch.add(sideWall);

    // Architectural timber pilasters along side walls
    for (let z = -10; z <= 10; z += 4) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.4, 0.52), palette.warmTimber);
      pilaster.position.set(side * 11.72, 3.7, z);
      pilaster.castShadow = true;
      pilaster.receiveShadow = true;
      arch.add(pilaster);
    }
  }

  // Acoustic timber wall slats behind stage
  for (let x = -9; x <= 9; x += 0.75) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.2, 0.12), palette.warmTimber);
    slat.position.set(x, 3.6, -13.55);
    arch.add(slat);
  }

  // Main keynote stage + truss
  const stage = createStageGroup(palette, 12.5, 5.2, 0.78, true);
  stage.group.position.set(0, 0, -10.2);
  arch.add(stage.group);
  for (const rp of stage.roofParts) {
    roof.add(rp);
  }

  // Ceiling acoustic coffer beams (in roof cutaway group)
  for (let z = -8; z <= 10; z += 4.5) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.45, 0.65), palette.darkWalnut);
    beam.position.set(0, 7.35, z);
    beam.castShadow = true;
    roof.add(beam);
  }

  const stageLight = new THREE.PointLight(0xffdfad, 2.2, 18, 1.5);
  stageLight.position.set(0, 5.8, -8.5);
  arch.add(stageLight);
  accentLights.push(stageLight);

  return {
    arch,
    roof,
    focalZ: -10.2,
    floorYForSeat: () => 0,
    defaultLayout: 'theatre',
    accentLights,
  };
}

function buildBanquetHall(
  palette: VenueMaterialPalette
): {
  arch: THREE.Group;
  roof: THREE.Group;
  focalZ: number;
  floorYForSeat: (z: number) => number;
  defaultLayout: LayoutMode;
  accentLights: THREE.PointLight[];
} {
  const arch = new THREE.Group();
  const roof = new THREE.Group();
  const accentLights: THREE.PointLight[] = [];

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), palette.marbleFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  arch.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 8.0, 0.35), palette.fabricCream);
  backWall.position.set(0, 4.0, -13.8);
  backWall.receiveShadow = true;
  arch.add(backWall);

  // Fluted grand columns with Lathe bases & capitals
  const colProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.45, 0),
    new THREE.Vector2(0.45, 0.25),
    new THREE.Vector2(0.32, 0.4),
    new THREE.Vector2(0.28, 7.0),
    new THREE.Vector2(0.46, 7.45),
    new THREE.Vector2(0.46, 7.7),
    new THREE.Vector2(0, 7.7),
  ];
  const colGeo = new THREE.LatheGeometry(colProfile, 16);
  for (const side of [-10.6, 10.6]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.0, 28), palette.wallPlaster);
    sideWall.position.set(side > 0 ? 12 : -12, 4.0, 0);
    sideWall.receiveShadow = true;
    arch.add(sideWall);

    for (let z = -10; z <= 10; z += 5) {
      const col = new THREE.Mesh(colGeo, palette.limestone);
      col.position.set(side, 0, z);
      col.castShadow = true;
      col.receiveShadow = true;
      arch.add(col);
    }
  }

  // Head-table raised dais at focal end
  const dais = createStageGroup(palette, 9.5, 4.0, 0.48, false);
  dais.group.position.set(0, 0, -10.8);
  arch.add(dais.group);
  for (const rp of dais.roofParts) roof.add(rp);

  // Three grand chandeliers in ceiling roof group
  for (const cz of [-6.5, 0.5, 7.5]) {
    const ch = createChandelierGroup(palette);
    ch.position.set(0, 7.6, cz);
    roof.add(ch);

    const pl = new THREE.PointLight(0xffd28e, 2.4, 15, 1.4);
    pl.position.set(0, 5.8, cz);
    arch.add(pl);
    accentLights.push(pl);
  }

  return {
    arch,
    roof,
    focalZ: -10.8,
    floorYForSeat: () => 0,
    defaultLayout: 'banquet',
    accentLights,
  };
}

function buildOutdoorGarden(
  palette: VenueMaterialPalette
): {
  arch: THREE.Group;
  roof: THREE.Group;
  focalZ: number;
  floorYForSeat: (z: number) => number;
  defaultLayout: LayoutMode;
  accentLights: THREE.PointLight[];
} {
  const arch = new THREE.Group();
  const roof = new THREE.Group();
  const accentLights: THREE.PointLight[] = [];

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), palette.lawnGround);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  arch.add(ground);

  // Limestone ceremony walkway
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 19), palette.limestone);
  walkway.position.set(0, 0.02, 2.5);
  walkway.receiveShadow = true;
  arch.add(walkway);

  // Covered Garden Pavilion
  const pav = createGardenPavilionGroup(palette);
  pav.group.position.set(0, 0, -9.2);
  arch.add(pav.group);
  for (const rp of pav.roofParts) roof.add(rp);

  // Perimeter manicured topiary trees
  const treeCoords: Array<[number, number, number]> = [
    [-9.5, -11.5, 1.15],
    [9.5, -11.5, 1.15],
    [-11.0, -4.5, 1.0],
    [11.0, -4.5, 1.0],
    [-11.0, 3.0, 1.1],
    [11.0, 3.0, 1.1],
    [-10.5, 10.0, 0.95],
    [10.5, 10.0, 0.95],
  ];
  for (const [x, z, sc] of treeCoords) {
    const tree = createTopiaryTreeGroup(palette, sc);
    tree.position.set(x, 0, z);
    arch.add(tree);
  }

  // Draped festoon string light poles & catenary bulbs
  const bulbGeo = new THREE.SphereGeometry(0.075, 10, 8);
  const bulbs = new THREE.InstancedMesh(bulbGeo, palette.warmEmissiveBulb, 28);
  const dummy = new THREE.Object3D();
  let bIdx = 0;

  for (const zLine of [-2.0, 4.5]) {
    for (const side of [-8.8, 8.8]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8), palette.darkWalnut);
      pole.position.set(side, 2.2, zLine);
      pole.castShadow = true;
      arch.add(pole);
    }
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.8, 4.3, zLine),
      new THREE.Vector3(0, 3.45, zLine),
      new THREE.Vector3(8.8, 4.3, zLine),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 24, 0.015, 6, false),
      palette.matteCharcoal
    );
    arch.add(cable);

    for (let k = 0; k < 14; k++) {
      const pt = cableCurve.getPoint((k + 0.5) / 14);
      dummy.position.set(pt.x, pt.y - 0.06, pt.z);
      dummy.updateMatrix();
      bulbs.setMatrixAt(bIdx++, dummy.matrix);
    }
  }
  bulbs.instanceMatrix.needsUpdate = true;
  bulbs.computeBoundingSphere();
  arch.add(bulbs);

  const pavLight = new THREE.PointLight(0xffcf86, 2.5, 18, 1.4);
  pavLight.position.set(0, 3.6, -9.2);
  arch.add(pavLight);
  accentLights.push(pavLight);

  return {
    arch,
    roof,
    focalZ: -9.2,
    floorYForSeat: () => 0,
    defaultLayout: 'banquet',
    accentLights,
  };
}

function buildRooftop(
  palette: VenueMaterialPalette
): {
  arch: THREE.Group;
  roof: THREE.Group;
  focalZ: number;
  floorYForSeat: (z: number) => number;
  defaultLayout: LayoutMode;
  accentLights: THREE.PointLight[];
} {
  const arch = new THREE.Group();
  const roof = new THREE.Group();
  const accentLights: THREE.PointLight[] = [];

  // Elevated rooftop deck slab
  const deck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 24), palette.teakDeck);
  deck.position.y = -0.25;
  deck.receiveShadow = true;
  arch.add(deck);

  // Frameless glass perimeter balustrade + stainless stanchions
  const glassSides: Array<[number, number, number, number]> = [
    [0, -11.9, 21.8, 0.05],
    [0, 11.9, 21.8, 0.05],
    [-10.9, 0, 0.05, 23.8],
    [10.9, 0, 0.05, 23.8],
  ];
  for (const [gx, gz, gw, gd] of glassSides) {
    const railGlass = new THREE.Mesh(new THREE.BoxGeometry(gw, 1.15, gd), palette.glassClear);
    railGlass.position.set(gx, 0.58, gz);
    arch.add(railGlass);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.04, gd + 0.04), palette.anodizedAluminum);
    cap.position.set(gx, 1.18, gz);
    arch.add(cap);
  }

  // Rooftop cocktail bar counter & stools
  const bar = createRooftopBarGroup(palette);
  bar.position.set(0, 0, -8.5);
  arch.add(bar);

  // Pergola timber ribs overhead (in roof cutaway group)
  for (let z = -10; z <= -3; z += 1.4) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.2, 0.16), palette.warmTimber);
    rafter.position.set(0, 4.1, z);
    rafter.castShadow = true;
    roof.add(rafter);
  }

  // Perimeter planter trees
  for (const [px, pz] of [
    [-9.2, -10.2],
    [9.2, -10.2],
    [-9.2, 10.2],
    [9.2, 10.2],
  ]) {
    const t = createTopiaryTreeGroup(palette, 0.8);
    t.position.set(px, 0, pz);
    arch.add(t);
  }

  // Distant skyline towers outside deck for horizon depth
  const towerPositions: Array<[number, number, number, number]> = [
    [-22, -26, 5.5, 22],
    [-11, -30, 6.2, 28],
    [3, -29, 5.0, 24],
    [17, -27, 6.8, 30],
    [-26, -6, 5.2, 19],
    [25, -4, 6.0, 25],
    [22, 16, 5.4, 18],
  ];
  for (const [tx, tz, tw, th] of towerPositions) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), palette.matteCharcoal);
    tower.position.set(tx, th / 2 - 14, tz);
    arch.add(tower);
  }

  const barLight = new THREE.PointLight(0xffb86b, 2.8, 16, 1.4);
  barLight.position.set(0, 2.8, -7.2);
  arch.add(barLight);
  accentLights.push(barLight);

  return {
    arch,
    roof,
    focalZ: -8.5,
    floorYForSeat: () => 0,
    defaultLayout: 'cocktail',
    accentLights,
  };
}

function buildStudio(
  palette: VenueMaterialPalette
): {
  arch: THREE.Group;
  roof: THREE.Group;
  focalZ: number;
  floorYForSeat: (z: number) => number;
  defaultLayout: LayoutMode;
  accentLights: THREE.PointLight[];
} {
  const arch = new THREE.Group();
  const roof = new THREE.Group();
  const accentLights: THREE.PointLight[] = [];

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 24), palette.epoxyFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  arch.add(floor);

  // Seamless curved infinity cyclorama wall (ExtrudeGeometry)
  const cycShape = new THREE.Shape();
  cycShape.moveTo(0, 0);
  cycShape.lineTo(1.8, 0);
  cycShape.quadraticCurveTo(0.3, 0.05, 0.2, 1.8);
  cycShape.lineTo(0.2, 6.2);
  cycShape.lineTo(0, 6.2);
  cycShape.closePath();

  const cycGeo = new THREE.ExtrudeGeometry(cycShape, {
    depth: 13.5,
    bevelEnabled: false,
    curveSegments: 16,
  });
  cycGeo.rotateY(Math.PI / 2);
  cycGeo.translate(-6.75, 0.01, -9.8);
  const cyc = new THREE.Mesh(cycGeo, palette.whiteCyclorama);
  cyc.receiveShadow = true;
  arch.add(cyc);

  // Central pedestal plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.38, 32), palette.wallPlaster);
  plinth.position.set(0, 0.19, -5.8);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  arch.add(plinth);

  // Two softbox light stands flanking shoot set
  for (const [lx, lz, rot] of [
    [-4.8, -3.2, 0.6],
    [4.8, -3.2, -0.6],
  ]) {
    const stand = createStudioLightStandGroup(palette);
    stand.position.set(lx, 0, lz);
    stand.rotation.y = rot;
    arch.add(stand);
  }

  // Overhead steel lighting grid (in roof group)
  for (let z = -7; z <= 6; z += 3.25) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 15, 8), palette.matteCharcoal);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(0, 5.9, z);
    roof.add(pipe);
  }

  const keyStudio = new THREE.PointLight(0xffffff, 2.8, 18, 1.3);
  keyStudio.position.set(-3.5, 4.2, -3.0);
  arch.add(keyStudio);
  accentLights.push(keyStudio);

  return {
    arch,
    roof,
    focalZ: -5.8,
    floorYForSeat: () => 0,
    defaultLayout: 'cocktail',
    accentLights,
  };
}

function buildAuditorium(
  palette: VenueMaterialPalette
): {
  arch: THREE.Group;
  roof: THREE.Group;
  focalZ: number;
  floorYForSeat: (z: number) => number;
  defaultLayout: LayoutMode;
  accentLights: THREE.PointLight[];
} {
  const arch = new THREE.Group();
  const roof = new THREE.Group();
  const accentLights: THREE.PointLight[] = [];

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 30), palette.matteCharcoal);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  arch.add(floor);

  // Back & acoustic timber walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, 8.8, 0.35), palette.darkWalnut);
  backWall.position.set(0, 4.4, -14.8);
  arch.add(backWall);

  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.8, 30), palette.darkWalnut);
    sw.position.set(side * 13, 4.4, 0);
    arch.add(sw);
  }

  // Grand Stage with Proscenium velvet wings
  const stage = createStageGroup(palette, 14.5, 5.8, 1.05, true);
  stage.group.position.set(0, 0, -10.8);
  arch.add(stage.group);
  for (const rp of stage.roofParts) roof.add(rp);

  for (const side of [-7.5, 7.5]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 6.2, 1.2), palette.velvetCrimson);
    wing.position.set(side, 4.1, -9.8);
    wing.castShadow = true;
    arch.add(wing);
  }

  // Tiered stadium seating risers (from z=1 to z=11)
  for (let tier = 0; tier < 5; tier++) {
    const zStart = 1.0 + tier * 2.1;
    const h = (tier + 1) * 0.32;
    const riser = new THREE.Mesh(new THREE.BoxGeometry(23.5, h, 2.1), palette.darkWalnut);
    riser.position.set(0, h / 2, zStart);
    riser.receiveShadow = true;
    riser.castShadow = true;
    arch.add(riser);
  }

  // Suspended acoustic canopy clouds (in roof group)
  for (let z = -5; z <= 8; z += 4.2) {
    const cloud = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.22, 2.2), palette.warmTimber);
    cloud.position.set(0, 7.6, z);
    cloud.rotation.x = 0.08;
    cloud.castShadow = true;
    roof.add(cloud);
  }

  const stageSpot = new THREE.PointLight(0xffdfb0, 2.6, 22, 1.4);
  stageSpot.position.set(0, 6.5, -8.5);
  arch.add(stageSpot);
  accentLights.push(stageSpot);

  const floorYForSeat = (z: number) => {
    if (z < 0) return 0;
    const tierIdx = Math.min(4, Math.max(0, Math.floor(z / 2.1)));
    return (tierIdx + 1) * 0.32;
  };

  return {
    arch,
    roof,
    focalZ: -10.8,
    floorYForSeat,
    defaultLayout: 'theatre',
    accentLights,
  };
}

export function buildVenue3DScene(venue: Venue, palette: VenueMaterialPalette): BuiltVenueScene {
  const root = new THREE.Group();

  let built;
  switch (venue.venueType) {
    case 'Banquet Hall':
      built = buildBanquetHall(palette);
      break;
    case 'Outdoor Garden':
      built = buildOutdoorGarden(palette);
      break;
    case 'Rooftop':
      built = buildRooftop(palette);
      break;
    case 'Studio':
      built = buildStudio(palette);
      break;
    case 'Auditorium':
      built = buildAuditorium(palette);
      break;
    case 'Conference Hall':
    case 'Community Centre':
    default:
      built = buildConferenceHall(palette);
      break;
  }

  root.add(built.arch);
  root.add(built.roof);

  // Build all 3 interchangeable event layout configurations
  const theatreSeats: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  for (let row = 0; row < 6; row++) {
    const z = -2.8 + row * 1.9;
    const y = built.floorYForSeat(z);
    for (let col = -4; col <= 4; col++) {
      if (col === 0) continue; // center aisle
      const x = col * 1.15;
      theatreSeats.push({ x, y, z, rotY: Math.PI });
    }
  }
  const theatreGroup = createInstancedSeats(theatreSeats, palette.fabricNavy, palette.matteCharcoal);

  const banquetCenters: Array<{ x: number; z: number }> = [
    { x: -5.2, z: -2.0 },
    { x: 0.0, z: -2.0 },
    { x: 5.2, z: -2.0 },
    { x: -5.2, z: 3.4 },
    { x: 0.0, z: 3.4 },
    { x: 5.2, z: 3.4 },
    { x: -5.2, z: 8.6 },
    { x: 5.2, z: 8.6 },
  ];
  const banquetSeats: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  for (const tc of banquetCenters) {
    const y = built.floorYForSeat(tc.z);
    for (let c = 0; c < 8; c++) {
      const a = (c / 8) * Math.PI * 2;
      const sx = tc.x + Math.cos(a) * 1.48;
      const sz = tc.z + Math.sin(a) * 1.48;
      const rotY = Math.atan2(tc.x - sx, tc.z - sz);
      banquetSeats.push({ x: sx, y, z: sz, rotY });
    }
  }
  const banquetGroup = new THREE.Group();
  banquetGroup.add(
    createInstancedBanquetTables(banquetCenters, palette),
    createInstancedSeats(banquetSeats, palette.fabricCream, palette.brushedBrass)
  );

  const cocktailCenters: Array<{ x: number; z: number }> = [
    { x: -4.8, z: -2.2 },
    { x: 0.0, z: -1.4 },
    { x: 4.8, z: -2.2 },
    { x: -5.6, z: 3.0 },
    { x: -1.6, z: 3.8 },
    { x: 2.6, z: 3.2 },
    { x: 6.0, z: 4.0 },
    { x: -3.2, z: 7.8 },
    { x: 3.2, z: 7.8 },
  ];
  const cocktailGroup = createInstancedCocktailTables(cocktailCenters, palette);

  root.add(theatreGroup, banquetGroup, cocktailGroup);

  const layoutGroups: Record<LayoutMode, THREE.Group> = {
    theatre: theatreGroup,
    banquet: banquetGroup,
    cocktail: cocktailGroup,
  };

  const cameraPresets: Record<CameraPresetKey, CameraPreset> = {
    overview: {
      key: 'overview',
      label: 'Overview',
      position: new THREE.Vector3(14.5, 9.5, 14.5),
      target: new THREE.Vector3(0, 1.8, -2.5),
    },
    focal: {
      key: 'focal',
      label: venue.venueType === 'Rooftop' ? 'Bar & Deck' : 'Stage View',
      position: new THREE.Vector3(0, 3.2, 2.5),
      target: new THREE.Vector3(0, 2.0, built.focalZ),
    },
    guest: {
      key: 'guest',
      label: 'Guest Eye',
      position: new THREE.Vector3(-4.2, 2.1, 8.8),
      target: new THREE.Vector3(0, 1.9, built.focalZ + 2),
    },
    plan: {
      key: 'plan',
      label: 'Floor Plan',
      position: new THREE.Vector3(0, 22.0, 4.5),
      target: new THREE.Vector3(0, 0, -1.0),
    },
  };

  const applyMood = (
    mood: LightingMood,
    scene: THREE.Scene,
    keyLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    accentLights: THREE.PointLight[]
  ) => {
    if (mood === 'daylight') {
      const bg = new THREE.Color(0xdce6f2);
      scene.background = bg;
      scene.fog = new THREE.FogExp2(0xdce6f2, 0.012);
      keyLight.color.setHex(0xfff8ed);
      keyLight.intensity = 2.4;
      keyLight.position.set(14, 22, 12);
      hemiLight.color.setHex(0xdbeafe);
      hemiLight.groundColor.setHex(0x64584b);
      hemiLight.intensity = 0.95;
      palette.warmEmissiveBulb.emissiveIntensity = 0.7;
      for (const l of accentLights) l.intensity = 1.1;
    } else if (mood === 'golden') {
      const bg = new THREE.Color(0xebd2b5);
      scene.background = bg;
      scene.fog = new THREE.FogExp2(0xebd2b5, 0.015);
      keyLight.color.setHex(0xffbe76);
      keyLight.intensity = 2.6;
      keyLight.position.set(18, 12, 14);
      hemiLight.color.setHex(0xfde68a);
      hemiLight.groundColor.setHex(0x523b2c);
      hemiLight.intensity = 0.78;
      palette.warmEmissiveBulb.emissiveIntensity = 1.6;
      for (const l of accentLights) l.intensity = 2.4;
    } else {
      const bg = new THREE.Color(0x0b1322);
      scene.background = bg;
      scene.fog = new THREE.FogExp2(0x0b1322, 0.018);
      keyLight.color.setHex(0x93c5fd);
      keyLight.intensity = 0.85;
      keyLight.position.set(-12, 18, 10);
      hemiLight.color.setHex(0x3b4d70);
      hemiLight.groundColor.setHex(0x1b191d);
      hemiLight.intensity = 0.45;
      palette.warmEmissiveBulb.emissiveIntensity = 2.6;
      for (const l of accentLights) l.intensity = 4.2;
    }
  };

  return {
    root,
    roofGroup: built.roof,
    layoutGroups,
    cameraPresets,
    defaultLayout: built.defaultLayout,
    applyMood,
    accentLights: built.accentLights,
  };
}
