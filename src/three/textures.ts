import * as THREE from 'three';

export interface ProceduralTextureSet {
  woodAlbedo: THREE.CanvasTexture;
  marbleAlbedo: THREE.CanvasTexture;
  lawnAlbedo: THREE.CanvasTexture;
  teakAlbedo: THREE.CanvasTexture;
  epoxyAlbedo: THREE.CanvasTexture;
  keynoteScreen: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeWoodPlanksCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9c734b';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const tones = ['#9a7048', '#a67b52', '#8d643f', '#a1764d', '#936a43'];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      ctx.fillStyle = tones[(row * 3 + col + 4) % tones.length];
      ctx.fillRect(x, y, 254, plankH - 2);

      // Wood grain streaks
      ctx.strokeStyle = 'rgba(62, 38, 18, 0.14)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y + 8 + g * 9;
        ctx.moveTo(x + 2, gy);
        ctx.bezierCurveTo(x + 80, gy + ((g % 2) - 0.5) * 4, x + 170, gy - ((g % 2) - 0.5) * 4, x + 252, gy);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(42, 26, 12, 0.35)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }
  return canvas;
}

function makeMarbleTileCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ebe6dc';
  ctx.fillRect(0, 0, 512, 512);

  const tile = 128;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const shade = ((r + c) % 2 === 0 ? '#eee9df' : '#e6dfd3');
      ctx.fillStyle = shade;
      ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);

      ctx.strokeStyle = 'rgba(130, 118, 102, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(c * tile + 12, r * tile + (c % 2) * 30 + 20);
      ctx.quadraticCurveTo(c * tile + 64, r * tile + 70, c * tile + 116, r * tile + 95);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(165, 155, 140, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * tile, 0);
    ctx.lineTo(i * tile, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * tile);
    ctx.lineTo(512, i * tile);
    ctx.stroke();
  }
  return canvas;
}

function makeLawnCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b6d38';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle mowed lawn stripes
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(84, 140, 68, 0.22)' : 'rgba(34, 72, 32, 0.16)';
    ctx.fillRect(i * 64, 0, 64, 512);
  }
  // Fine organic blade speckles (deterministic)
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(116, 174, 88, 0.28)' : 'rgba(28, 58, 28, 0.25)';
    ctx.fillRect(x, y, 2, 4);
  }
  return canvas;
}

function makeTeakDeckCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#734f32';
  ctx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < 16; r++) {
    const y = r * 32;
    ctx.fillStyle = r % 3 === 0 ? '#7d5739' : r % 3 === 1 ? '#6b492e' : '#745034';
    ctx.fillRect(0, y, 512, 29);
    ctx.fillStyle = '#2c1e13';
    ctx.fillRect(0, y + 29, 512, 3);
  }
  return canvas;
}

function makeEpoxyStudioCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#262b34';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = i * 128;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }
  return canvas;
}

function makeKeynoteScreenCanvas(venueName: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#0b192e');
  grad.addColorStop(0.55, '#12314b');
  grad.addColorStop(1, '#0d5e66');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 64; x < 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Accent bar
  ctx.fillStyle = '#e69d3b';
  ctx.fillRect(88, 130, 84, 6);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('VENUEORA SPATIAL PREVIEW', 88, 178);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 46px system-ui, -apple-system, sans-serif';
  ctx.fillText(venueName.slice(0, 32), 88, 245);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '400 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Interactive Stage, Acoustic & Seating Configuration', 88, 298);

  return canvas;
}

function makeContactShadowCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
  grad.addColorStop(0, 'rgba(10, 16, 28, 0.45)');
  grad.addColorStop(0.55, 'rgba(10, 16, 28, 0.18)');
  grad.addColorStop(1, 'rgba(10, 16, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

export function createProceduralTextures(
  renderer: THREE.WebGLRenderer,
  venueName: string
): ProceduralTextureSet {
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const woodAlbedo = configureColorTexture(makeWoodPlanksCanvas(), 6, 6, maxAnisotropy);
  const marbleAlbedo = configureColorTexture(makeMarbleTileCanvas(), 5, 5, maxAnisotropy);
  const lawnAlbedo = configureColorTexture(makeLawnCanvas(), 10, 10, maxAnisotropy);
  const teakAlbedo = configureColorTexture(makeTeakDeckCanvas(), 5, 5, maxAnisotropy);
  const epoxyAlbedo = configureColorTexture(makeEpoxyStudioCanvas(), 5, 5, maxAnisotropy);

  const keynoteScreen = new THREE.CanvasTexture(makeKeynoteScreenCanvas(venueName));
  keynoteScreen.colorSpace = THREE.SRGBColorSpace;
  keynoteScreen.anisotropy = maxAnisotropy;
  keynoteScreen.needsUpdate = true;

  const contactShadow = new THREE.CanvasTexture(makeContactShadowCanvas());
  contactShadow.needsUpdate = true;

  return {
    woodAlbedo,
    marbleAlbedo,
    lawnAlbedo,
    teakAlbedo,
    epoxyAlbedo,
    keynoteScreen,
    contactShadow,
    dispose: () => {
      woodAlbedo.dispose();
      marbleAlbedo.dispose();
      lawnAlbedo.dispose();
      teakAlbedo.dispose();
      epoxyAlbedo.dispose();
      keynoteScreen.dispose();
      contactShadow.dispose();
    },
  };
}
