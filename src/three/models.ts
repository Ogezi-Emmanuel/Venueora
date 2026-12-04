import * as THREE from 'three';
import { VenueMaterialPalette } from './materials';

const _dummy = new THREE.Object3D();

export function addContactShadow(
  parent: THREE.Object3D,
  mat: THREE.Material,
  width: number,
  depth: number,
  y = 0.008
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  parent.add(mesh);
  return mesh;
}

/** Composite Speaker Lectern Group (6 parts, bottom-center pivot y=0) */
export function createSpeakerPodiumGroup(palette: VenueMaterialPalette): THREE.Group {
  const group = new THREE.Group();

  // 1. Stepped beveled base plinth
  const baseShape = new THREE.Shape();
  baseShape.moveTo(-0.42, -0.32);
  baseShape.lineTo(0.42, -0.32);
  baseShape.lineTo(0.42, 0.32);
  baseShape.lineTo(-0.42, 0.32);
  baseShape.closePath();
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  baseGeo.rotateX(-Math.PI / 2);
  const base = new THREE.Mesh(baseGeo, palette.darkWalnut);
  base.position.y = 0.018;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // 2. Tapered timber pedestal column
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.02, 0.32), palette.warmTimber);
  col.position.y = 0.59;
  col.castShadow = true;
  col.receiveShadow = true;
  group.add(col);

  // 3. Brushed brass trim collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.36), palette.brushedBrass);
  collar.position.y = 1.1;
  collar.castShadow = true;
  group.add(collar);

  // 4. Angled glass & oak reading deck
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.52), palette.darkWalnut);
  desk.position.set(0, 1.16, 0.03);
  desk.rotation.x = 0.18;
  desk.castShadow = true;
  group.add(desk);

  // 5 & 6. Dual gooseneck microphones via TubeGeometry
  for (const side of [-0.18, 0.18]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side, 1.18, -0.08),
      new THREE.Vector3(side, 1.38, -0.02),
      new THREE.Vector3(side * 0.72, 1.44, 0.14),
    ]);
    const micStem = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.011, 8, false), palette.matteCharcoal);
    micStem.castShadow = true;
    group.add(micStem);
  }

  addContactShadow(group, palette.contactShadowMat, 1.3, 1.1);
  return group;
}

/** Composite Stage & Truss Assembly (10 parts, bottom-center pivot y=0) */
export function createStageGroup(
  palette: VenueMaterialPalette,
  width = 12,
  depth = 5.5,
  height = 0.75,
  includeScreen = true
): { group: THREE.Group; roofParts: THREE.Object3D[] } {
  const group = new THREE.Group();
  const roofParts: THREE.Object3D[] = [];

  // 1. Extruded main stage deck with bevels
  const deckShape = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  deckShape.moveTo(-hw, -hd);
  deckShape.lineTo(hw, -hd);
  deckShape.lineTo(hw, hd);
  deckShape.lineTo(-hw, hd);
  deckShape.closePath();

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: height - 0.04,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  deckGeo.rotateX(-Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, palette.stageDeck);
  deck.position.y = 0.03;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // 2. Warm oak stage surface inlay
  const inlay = new THREE.Mesh(new THREE.BoxGeometry(width - 0.3, 0.03, depth - 0.3), palette.warmTimber);
  inlay.position.y = height + 0.005;
  inlay.receiveShadow = true;
  group.add(inlay);

  // 3. Recessed LED fascia strip along front edge
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.4, 0.05, 0.04), palette.stageAccentLed);
  ledStrip.position.set(0, height - 0.14, hd + 0.02);
  group.add(ledStrip);

  // 4 & 5. Flanking 3-step access stairs
  for (const dir of [-1, 1]) {
    for (let s = 0; s < 3; s++) {
      const stepH = (height / 3) * (s + 1);
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, stepH, 0.36),
        palette.matteCharcoal
      );
      stepMesh.position.set(dir * (hw - 1.2), stepH / 2, hd + 0.2 + (2 - s) * 0.36);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      group.add(stepMesh);
    }
  }

  // 6. Podium mounted front-center
  const podium = createSpeakerPodiumGroup(palette);
  podium.position.set(-1.6, height + 0.02, hd - 1.0);
  group.add(podium);

  // 7. LED Backdrop Wall & Screen
  if (includeScreen) {
    const backdropFrame = new THREE.Mesh(
      new THREE.BoxGeometry(width - 1.4, 4.4, 0.22),
      palette.matteCharcoal
    );
    backdropFrame.position.set(0, height + 2.25, -hd + 0.35);
    backdropFrame.castShadow = true;
    group.add(backdropFrame);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width - 1.9, 3.85),
      palette.keynoteDisplay
    );
    screenMesh.position.set(0, height + 2.25, -hd + 0.48);
    group.add(screenMesh);
  }

  // 8-10. Overhead Truss & 4 Stage Spotlight Cans
  const trussGroup = new THREE.Group();
  const trussY = height + 5.1;
  const trussBeam = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.6, 0.32, 0.32),
    palette.anodizedAluminum
  );
  trussBeam.position.set(0, trussY, hd - 0.5);
  trussBeam.castShadow = true;
  trussGroup.add(trussBeam);

  for (const xSide of [-hw + 0.4, hw - 0.4]) {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, trussY, 12),
      palette.anodizedAluminum
    );
    tower.position.set(xSide, trussY / 2, hd - 0.5);
    tower.castShadow = true;
    trussGroup.add(tower);
  }

  const spotPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.14, 0.32),
    new THREE.Vector2(0.08, 0.36),
    new THREE.Vector2(0, 0.36),
  ];
  const spotGeo = new THREE.LatheGeometry(spotPoints, 14);
  for (let i = 0; i < 4; i++) {
    const sx = -width * 0.32 + i * (width * 0.213);
    const can = new THREE.Mesh(spotGeo, palette.matteCharcoal);
    can.position.set(sx, trussY - 0.25, hd - 0.5);
    can.rotation.x = Math.PI * 0.72;
    trussGroup.add(can);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), palette.warmEmissiveBulb);
    lens.position.set(sx, trussY - 0.42, hd - 0.34);
    lens.rotation.x = Math.PI * 0.22;
    trussGroup.add(lens);
  }

  group.add(trussGroup);
  roofParts.push(trussGroup);

  return { group, roofParts };
}

/** Composite Chandelier Group (Lathe canopy + double brass rings + 8 warm globes) */
export function createChandelierGroup(palette: VenueMaterialPalette): THREE.Group {
  const group = new THREE.Group();

  const canopyProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.06, 0.14),
    new THREE.Vector2(0, 0.14),
  ];
  const canopy = new THREE.Mesh(new THREE.LatheGeometry(canopyProfile, 20), palette.brushedBrass);
  canopy.position.y = 0;
  group.add(canopy);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 10), palette.brushedBrass);
  rod.position.y = -0.68;
  group.add(rod);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.032, 10, 36), palette.brushedBrass);
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = -1.35;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.026, 10, 28), palette.brushedBrass);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = -1.62;
  group.add(innerRing);

  const globeGeo = new THREE.SphereGeometry(0.11, 14, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gx = Math.cos(a) * 1.15;
    const gz = Math.sin(a) * 1.15;
    const globe = new THREE.Mesh(globeGeo, palette.warmEmissiveBulb);
    globe.position.set(gx, -1.24, gz);
    group.add(globe);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const globe = new THREE.Mesh(globeGeo, palette.warmEmissiveBulb);
    globe.scale.setScalar(0.85);
    globe.position.set(Math.cos(a) * 0.62, -1.52, Math.sin(a) * 0.62);
    group.add(globe);
  }

  return group;
}

/** Composite Garden Pavilion (9 parts, bottom-center pivot y=0) */
export function createGardenPavilionGroup(
  palette: VenueMaterialPalette
): { group: THREE.Group; roofParts: THREE.Object3D[] } {
  const group = new THREE.Group();
  const roofParts: THREE.Object3D[] = [];

  // 1. Stone plinth slab
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.24, 8.5), palette.limestone);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2-5. Four timber columns on limestone footings
  const postX = [-4.6, 4.6];
  const postZ = [-3.6, 3.6];
  for (const x of postX) {
    for (const z of postZ) {
      const footing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.55), palette.limestone);
      footing.position.set(x, 0.41, z);
      footing.castShadow = true;
      footing.receiveShadow = true;
      group.add(footing);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), palette.warmTimber);
      post.position.set(x, 2.48, z);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    }
  }

  // 6. Roof & Pergola Assembly
  const roofGroup = new THREE.Group();
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.26, 8.0), palette.darkWalnut);
  fascia.position.y = 4.42;
  fascia.castShadow = true;
  roofGroup.add(fascia);

  // Pitched extruded canopy
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-5.3, 0);
  gableShape.lineTo(0, 1.55);
  gableShape.lineTo(5.3, 0);
  gableShape.lineTo(4.9, 0);
  gableShape.lineTo(0, 1.32);
  gableShape.lineTo(-4.9, 0);
  gableShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 8.4,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 4.55, -4.2);
  const roof = new THREE.Mesh(roofGeo, palette.fabricCream);
  roof.castShadow = true;
  roofGroup.add(roof);

  // Central chandelier inside pavilion
  const chandy = createChandelierGroup(palette);
  chandy.position.set(0, 4.6, 0);
  roofGroup.add(chandy);

  group.add(roofGroup);
  roofParts.push(roofGroup);

  addContactShadow(group, palette.contactShadowMat, 12.2, 10.0);
  return { group, roofParts };
}

/** Composite Rooftop Cocktail Bar Counter + Stools (8 parts, bottom-center pivot y=0) */
export function createRooftopBarGroup(palette: VenueMaterialPalette): THREE.Group {
  const group = new THREE.Group();

  // 1. Monolithic counter base
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.04, 0.9), palette.darkWalnut);
  base.position.y = 0.52;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // 2. Marble countertop slab
  const top = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.08, 1.2), palette.marbleFloor);
  top.position.set(0, 1.08, 0.08);
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // 3. Tubular brass footrail via TubeGeometry
  const railCurve = new THREE.LineCurve3(
    new THREE.Vector3(-3.0, 0.2, 0.64),
    new THREE.Vector3(3.0, 0.2, 0.64)
  );
  const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 8, 0.025, 8, false), palette.brushedBrass);
  group.add(rail);

  // 4. Backlit display shelves
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 0.28), palette.matteCharcoal);
  backWall.position.set(0, 1.25, -1.65);
  backWall.castShadow = true;
  group.add(backWall);

  for (let s = 0; s < 3; s++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.05, 0.34), palette.warmEmissiveBulb);
    shelf.position.set(0, 0.95 + s * 0.58, -1.42);
    group.add(shelf);
  }

  // 5-8. Four barstools (Lathe base + seat)
  const stoolProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.22, 0),
    new THREE.Vector2(0.04, 0.05),
    new THREE.Vector2(0.03, 0.72),
    new THREE.Vector2(0.18, 0.75),
    new THREE.Vector2(0.18, 0.84),
    new THREE.Vector2(0, 0.84),
  ];
  const stoolGeo = new THREE.LatheGeometry(stoolProfile, 16);
  for (let i = 0; i < 4; i++) {
    const stool = new THREE.Mesh(stoolGeo, palette.brushedBrass);
    stool.position.set(-2.1 + i * 1.4, 0, 1.05);
    stool.castShadow = true;
    group.add(stool);

    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 16), palette.fabricNavy);
    cushion.position.set(-2.1 + i * 1.4, 0.85, 1.05);
    cushion.castShadow = true;
    group.add(cushion);
  }

  addContactShadow(group, palette.contactShadowMat, 7.6, 3.6);
  return group;
}

/** Composite Topiary Planter Tree (4 parts, bottom-center pivot y=0) */
export function createTopiaryTreeGroup(palette: VenueMaterialPalette, scale = 1): THREE.Group {
  const group = new THREE.Group();

  const planterProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.42, 0.65),
    new THREE.Vector2(0.46, 0.72),
    new THREE.Vector2(0.36, 0.72),
    new THREE.Vector2(0.32, 0.55),
    new THREE.Vector2(0, 0.55),
  ];
  const planter = new THREE.Mesh(new THREE.LatheGeometry(planterProfile, 16), palette.terracotta);
  planter.castShadow = true;
  planter.receiveShadow = true;
  group.add(planter);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.6, 10), palette.darkWalnut);
  trunk.position.y = 1.35;
  trunk.castShadow = true;
  group.add(trunk);

  const lowerCanopy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), palette.foliageDeep);
  lowerCanopy.position.y = 2.25;
  lowerCanopy.castShadow = true;
  group.add(lowerCanopy);

  const upperCanopy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 1), palette.foliageBright);
  upperCanopy.position.y = 3.05;
  upperCanopy.castShadow = true;
  group.add(upperCanopy);

  group.scale.setScalar(scale);
  addContactShadow(group, palette.contactShadowMat, 1.4, 1.4);
  return group;
}

/** Composite Cinema Studio Softbox & Stand Group (5 parts, bottom-center pivot y=0) */
export function createStudioLightStandGroup(palette: VenueMaterialPalette): THREE.Group {
  const group = new THREE.Group();

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.16, 12), palette.anodizedAluminum);
  collar.position.y = 0.72;
  group.add(collar);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.92, 8), palette.matteCharcoal);
    leg.position.set(Math.cos(a) * 0.28, 0.36, Math.sin(a) * 0.28);
    leg.rotation.z = Math.cos(a) * 0.52;
    leg.rotation.x = -Math.sin(a) * 0.52;
    leg.castShadow = true;
    group.add(leg);
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 2.35, 10), palette.anodizedAluminum);
  mast.position.y = 1.85;
  mast.castShadow = true;
  group.add(mast);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.48), palette.matteCharcoal);
  housing.position.set(0, 3.05, 0);
  housing.rotation.x = 0.24;
  housing.castShadow = true;
  group.add(housing);

  const diffuser = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.76), palette.warmEmissiveBulb);
  diffuser.position.set(0, 2.99, 0.25);
  diffuser.rotation.x = 0.24;
  group.add(diffuser);

  addContactShadow(group, palette.contactShadowMat, 1.2, 1.2);
  return group;
}

/** Instanced Chairs Array for Theatre / Auditorium / Banquet Layouts */
export function createInstancedSeats(
  positions: Array<{ x: number; y: number; z: number; rotY: number }>,
  seatMaterial: THREE.Material,
  frameMaterial: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const count = positions.length;
  if (count === 0) return group;

  const cushionGeo = new THREE.BoxGeometry(0.46, 0.08, 0.44);
  const backGeo = new THREE.BoxGeometry(0.44, 0.46, 0.07);
  const baseGeo = new THREE.CylinderGeometry(0.03, 0.16, 0.38, 8);

  const cushions = new THREE.InstancedMesh(cushionGeo, seatMaterial, count);
  const backs = new THREE.InstancedMesh(backGeo, seatMaterial, count);
  const bases = new THREE.InstancedMesh(baseGeo, frameMaterial, count);

  cushions.castShadow = true;
  cushions.receiveShadow = true;
  backs.castShadow = true;

  for (let i = 0; i < count; i++) {
    const p = positions[i];

    _dummy.position.set(p.x, p.y + 0.42, p.z);
    _dummy.rotation.set(0, p.rotY, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    cushions.setMatrixAt(i, _dummy.matrix);

    const backOffsetX = -Math.sin(p.rotY) * 0.2;
    const backOffsetZ = -Math.cos(p.rotY) * 0.2;
    _dummy.position.set(p.x + backOffsetX, p.y + 0.67, p.z + backOffsetZ);
    _dummy.rotation.set(-0.08, p.rotY, 0);
    _dummy.updateMatrix();
    backs.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(p.x, p.y + 0.19, p.z);
    _dummy.rotation.set(0, p.rotY, 0);
    _dummy.updateMatrix();
    bases.setMatrixAt(i, _dummy.matrix);
  }

  cushions.instanceMatrix.needsUpdate = true;
  backs.instanceMatrix.needsUpdate = true;
  bases.instanceMatrix.needsUpdate = true;

  cushions.computeBoundingSphere();
  backs.computeBoundingSphere();
  bases.computeBoundingSphere();

  group.add(cushions, backs, bases);
  return group;
}

/** Instanced Round Banquet Tables + Centerpieces */
export function createInstancedBanquetTables(
  centers: Array<{ x: number; z: number }>,
  palette: VenueMaterialPalette
): THREE.Group {
  const group = new THREE.Group();
  const count = centers.length;
  if (count === 0) return group;

  const clothGeo = new THREE.CylinderGeometry(0.95, 1.02, 0.74, 24);
  const topGeo = new THREE.CylinderGeometry(0.96, 0.96, 0.04, 24);
  const vaseGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.24, 12);

  const cloths = new THREE.InstancedMesh(clothGeo, palette.tableCloth, count);
  const tops = new THREE.InstancedMesh(topGeo, palette.fabricCream, count);
  const vases = new THREE.InstancedMesh(vaseGeo, palette.brushedBrass, count);

  cloths.castShadow = true;
  cloths.receiveShadow = true;
  tops.receiveShadow = true;

  for (let i = 0; i < count; i++) {
    const c = centers[i];
    _dummy.position.set(c.x, 0.37, c.z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    cloths.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(c.x, 0.75, c.z);
    _dummy.updateMatrix();
    tops.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(c.x, 0.89, c.z);
    _dummy.updateMatrix();
    vases.setMatrixAt(i, _dummy.matrix);
  }

  cloths.instanceMatrix.needsUpdate = true;
  tops.instanceMatrix.needsUpdate = true;
  vases.instanceMatrix.needsUpdate = true;

  cloths.computeBoundingSphere();
  tops.computeBoundingSphere();
  vases.computeBoundingSphere();

  group.add(cloths, tops, vases);
  return group;
}

/** Instanced Cocktail High-Top Tables */
export function createInstancedCocktailTables(
  centers: Array<{ x: number; z: number }>,
  palette: VenueMaterialPalette
): THREE.Group {
  const group = new THREE.Group();
  const count = centers.length;
  if (count === 0) return group;

  const topGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.04, 20);
  const stemGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.05, 10);
  const footGeo = new THREE.CylinderGeometry(0.28, 0.3, 0.03, 16);

  const tops = new THREE.InstancedMesh(topGeo, palette.warmTimber, count);
  const stems = new THREE.InstancedMesh(stemGeo, palette.matteCharcoal, count);
  const feet = new THREE.InstancedMesh(footGeo, palette.matteCharcoal, count);

  tops.castShadow = true;
  stems.castShadow = true;

  for (let i = 0; i < count; i++) {
    const c = centers[i];
    _dummy.position.set(c.x, 1.06, c.z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.updateMatrix();
    tops.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(c.x, 0.53, c.z);
    _dummy.updateMatrix();
    stems.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(c.x, 0.015, c.z);
    _dummy.updateMatrix();
    feet.setMatrixAt(i, _dummy.matrix);
  }

  tops.instanceMatrix.needsUpdate = true;
  stems.instanceMatrix.needsUpdate = true;
  feet.instanceMatrix.needsUpdate = true;

  tops.computeBoundingSphere();
  stems.computeBoundingSphere();
  feet.computeBoundingSphere();

  group.add(tops, stems, feet);
  return group;
}
