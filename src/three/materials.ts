import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface VenueMaterialPalette {
  woodFloor: THREE.MeshStandardMaterial;
  marbleFloor: THREE.MeshPhysicalMaterial;
  lawnGround: THREE.MeshStandardMaterial;
  teakDeck: THREE.MeshStandardMaterial;
  epoxyFloor: THREE.MeshStandardMaterial;
  wallPlaster: THREE.MeshStandardMaterial;
  warmTimber: THREE.MeshStandardMaterial;
  darkWalnut: THREE.MeshStandardMaterial;
  brushedBrass: THREE.MeshStandardMaterial;
  anodizedAluminum: THREE.MeshStandardMaterial;
  matteCharcoal: THREE.MeshStandardMaterial;
  fabricNavy: THREE.MeshStandardMaterial;
  fabricCream: THREE.MeshStandardMaterial;
  tableCloth: THREE.MeshStandardMaterial;
  glassClear: THREE.MeshPhysicalMaterial;
  stageDeck: THREE.MeshStandardMaterial;
  warmEmissiveBulb: THREE.MeshStandardMaterial;
  stageAccentLed: THREE.MeshStandardMaterial;
  keynoteDisplay: THREE.MeshStandardMaterial;
  foliageDeep: THREE.MeshStandardMaterial;
  foliageBright: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  velvetCrimson: THREE.MeshStandardMaterial;
  whiteCyclorama: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createVenueMaterialPalette(textures: ProceduralTextureSet): VenueMaterialPalette {
  const all: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  const woodFloor = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodAlbedo,
      roughness: 0.56,
      metalness: 0.04,
    })
  );

  const marbleFloor = track(
    new THREE.MeshPhysicalMaterial({
      map: textures.marbleAlbedo,
      roughness: 0.24,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    })
  );

  const lawnGround = track(
    new THREE.MeshStandardMaterial({
      map: textures.lawnAlbedo,
      roughness: 0.92,
      metalness: 0.0,
    })
  );

  const teakDeck = track(
    new THREE.MeshStandardMaterial({
      map: textures.teakAlbedo,
      roughness: 0.68,
      metalness: 0.03,
    })
  );

  const epoxyFloor = track(
    new THREE.MeshStandardMaterial({
      map: textures.epoxyAlbedo,
      roughness: 0.34,
      metalness: 0.12,
    })
  );

  const wallPlaster = track(
    new THREE.MeshStandardMaterial({
      color: 0xeae5dc,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const warmTimber = track(
    new THREE.MeshStandardMaterial({
      color: 0xa46f43,
      roughness: 0.62,
      metalness: 0.04,
    })
  );

  const darkWalnut = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b281c,
      roughness: 0.52,
      metalness: 0.05,
    })
  );

  const brushedBrass = track(
    new THREE.MeshStandardMaterial({
      color: 0xd1a858,
      roughness: 0.28,
      metalness: 0.88,
    })
  );

  const anodizedAluminum = track(
    new THREE.MeshStandardMaterial({
      color: 0xbec5cf,
      roughness: 0.32,
      metalness: 0.85,
    })
  );

  const matteCharcoal = track(
    new THREE.MeshStandardMaterial({
      color: 0x202734,
      roughness: 0.78,
      metalness: 0.18,
    })
  );

  const fabricNavy = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  const fabricCream = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.84,
      metalness: 0.0,
    })
  );

  const tableCloth = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8f5ef,
      roughness: 0.82,
      metalness: 0.0,
    })
  );

  const glassClear = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.0,
      transparent: true,
      opacity: 0.34,
      ior: 1.5,
      reflectivity: 0.8,
    })
  );

  const stageDeck = track(
    new THREE.MeshStandardMaterial({
      color: 0x1c2330,
      roughness: 0.64,
      metalness: 0.14,
    })
  );

  const warmEmissiveBulb = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff5db,
      emissive: 0xffc876,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.0,
    })
  );

  const stageAccentLed = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.15,
      roughness: 0.3,
      metalness: 0.1,
    })
  );

  const keynoteDisplay = track(
    new THREE.MeshStandardMaterial({
      map: textures.keynoteScreen,
      emissiveMap: textures.keynoteScreen,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.05,
    })
  );

  const foliageDeep = track(
    new THREE.MeshStandardMaterial({
      color: 0x26542c,
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const foliageBright = track(
    new THREE.MeshStandardMaterial({
      color: 0x457c3a,
      roughness: 0.85,
      metalness: 0.0,
    })
  );

  const limestone = track(
    new THREE.MeshStandardMaterial({
      color: 0xd8d1c5,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const terracotta = track(
    new THREE.MeshStandardMaterial({
      color: 0xb45d3b,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  const velvetCrimson = track(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d2f,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const whiteCyclorama = track(
    new THREE.MeshStandardMaterial({
      color: 0xf6f7f9,
      roughness: 0.84,
      metalness: 0.0,
    })
  );

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );

  return {
    woodFloor,
    marbleFloor,
    lawnGround,
    teakDeck,
    epoxyFloor,
    wallPlaster,
    warmTimber,
    darkWalnut,
    brushedBrass,
    anodizedAluminum,
    matteCharcoal,
    fabricNavy,
    fabricCream,
    tableCloth,
    glassClear,
    stageDeck,
    warmEmissiveBulb,
    stageAccentLed,
    keynoteDisplay,
    foliageDeep,
    foliageBright,
    limestone,
    terracotta,
    velvetCrimson,
    whiteCyclorama,
    contactShadowMat,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
