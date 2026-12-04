import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  LayoutGrid,
  Sun,
} from 'lucide-react';
import { Venue } from '../types';
import { createVenueMaterialPalette } from '../three/materials';
import { createProceduralTextures } from '../three/textures';
import {
  buildVenue3DScene,
  CameraPresetKey,
  LayoutMode,
  LightingMood,
} from '../three/venueSceneBuilder';

interface Venue3DViewerProps {
  venue: Venue;
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /SwiftShader|llvmpipe|Microsoft Basic Render/i.test(name);
    }
  } catch {
    // Fallback
  }
  return false;
}

// Pre-allocated scratch vectors to avoid GC churn inside animation frames
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();

export const Venue3DViewer: React.FC<Venue3DViewerProps> = ({ venue }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [activeLayout, setActiveLayout] = useState<LayoutMode>('theatre');
  const [mood, setMood] = useState<LightingMood>('golden');
  const [preset, setPreset] = useState<CameraPresetKey>('overview');
  const [showRoof, setShowRoof] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const stateCallbacksRef = useRef<{
    applyLayout?: (mode: LayoutMode) => void;
    applyMood?: (m: LightingMood) => void;
    applyPreset?: (p: CameraPresetKey) => void;
    applyRoof?: (visible: boolean) => void;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 160);
    camera.position.set(14.5, 9.5, 14.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 4;
    controls.maxDistance = 36;
    controls.target.set(0, 1.8, -2.5);
    controls.update();

    // Key Directional Light + Hemisphere Sky/Ground Fill
    const keyLight = new THREE.DirectionalLight(0xffbe76, 2.5);
    keyLight.position.set(18, 12, 14);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 65;
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 22;
    keyLight.shadow.camera.bottom = -22;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x523b2c, 0.8);
    scene.add(hemiLight);

    const textures = createProceduralTextures(renderer, venue.name);
    const palette = createVenueMaterialPalette(textures);
    const built = buildVenue3DScene(venue, palette);
    scene.add(built.root);

    setActiveLayout(built.defaultLayout);
    setPreset('overview');
    setShowRoof(true);

    // Camera transition state
    let transitioningCamera = false;
    _desiredCamPos.copy(built.cameraPresets.overview.position);
    _desiredTarget.copy(built.cameraPresets.overview.target);

    // Coalesced rendering for software GL or idle savings
    let renderScheduled = false;
    let rafId = 0;
    let lastTime = performance.now();

    const drawFrame = () => {
      renderScheduled = false;
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      let needsAnotherFrame = false;

      if (transitioningCamera) {
        const lambda = isSoftwareGl ? 12 : 6.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _desiredTarget.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _desiredTarget.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _desiredTarget.z, lambda, delta);

        if (
          camera.position.distanceToSquared(_desiredCamPos) < 0.002 &&
          controls.target.distanceToSquared(_desiredTarget) < 0.002
        ) {
          camera.position.copy(_desiredCamPos);
          controls.target.copy(_desiredTarget);
          transitioningCamera = false;
        } else {
          needsAnotherFrame = true;
        }
      }

      if (controls.enableDamping) {
        const damped = controls.update();
        if (damped) needsAnotherFrame = true;
      } else {
        controls.update();
      }

      renderer.render(scene, camera);

      if (needsAnotherFrame) {
        scheduleRender();
      }
    };

    const scheduleRender = () => {
      if (renderScheduled) return;
      renderScheduled = true;
      if (isSoftwareGl) {
        rafId = window.requestAnimationFrame(() => {
          window.setTimeout(drawFrame, 0);
        });
      } else {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const applyLayoutImmediate = (mode: LayoutMode) => {
      built.layoutGroups.theatre.visible = mode === 'theatre';
      built.layoutGroups.banquet.visible = mode === 'banquet';
      built.layoutGroups.cocktail.visible = mode === 'cocktail';
      scheduleRender();
    };

    const applyMoodImmediate = (nextMood: LightingMood) => {
      built.applyMood(nextMood, scene, keyLight, hemiLight, built.accentLights);
      scheduleRender();
    };

    const applyPresetSmooth = (key: CameraPresetKey) => {
      const targetPreset = built.cameraPresets[key];
      if (!targetPreset) return;
      _desiredCamPos.copy(targetPreset.position);
      _desiredTarget.copy(targetPreset.target);
      transitioningCamera = true;
      scheduleRender();
    };

    const applyRoofImmediate = (visible: boolean) => {
      built.roofGroup.visible = visible;
      scheduleRender();
    };

    stateCallbacksRef.current = {
      applyLayout: applyLayoutImmediate,
      applyMood: applyMoodImmediate,
      applyPreset: applyPresetSmooth,
      applyRoof: applyRoofImmediate,
    };

    // Initialize default layout & mood
    applyLayoutImmediate(built.defaultLayout);
    applyMoodImmediate('golden');
    scheduleRender();

    const onControlStart = () => {
      transitioningCamera = false;
    };
    const onControlChange = () => {
      scheduleRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width);
        const h = Math.max(1, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        scheduleRender();
      }
    });
    resizeObserver.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
        }
      });

      palette.dispose();
      textures.dispose();
      envTarget.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [venue]);

  const handleLayoutChange = (mode: LayoutMode) => {
    setActiveLayout(mode);
    stateCallbacksRef.current.applyLayout?.(mode);
  };

  const handleMoodChange = (nextMood: LightingMood) => {
    setMood(nextMood);
    stateCallbacksRef.current.applyMood?.(nextMood);
  };

  const handlePresetChange = (key: CameraPresetKey) => {
    setPreset(key);
    stateCallbacksRef.current.applyPreset?.(key);
  };

  const handleRoofToggle = () => {
    const next = !showRoof;
    setShowRoof(next);
    stateCallbacksRef.current.applyRoof?.(next);
  };

  const cameraLabels: Array<{ key: CameraPresetKey; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'focal', label: venue.venueType === 'Rooftop' ? 'Bar & Deck' : 'Stage' },
    { key: 'guest', label: 'Guest View' },
    { key: 'plan', label: 'Floor Plan' },
  ];

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        aria-label={`Interactive 3D architectural tour of ${venue.name}`}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      />

      {/* Compact Collapsible Bottom Control Dock (solid dark slate, zero backdrop-filter) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: '16px',
          transform: 'translateX(-50%)',
          zIndex: 20,
          maxWidth: 'calc(100vw - 24px)',
          background: 'rgba(15, 23, 42, 0.94)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderRadius: '14px',
          color: '#f8fafc',
          boxShadow: '0 14px 34px rgba(2, 6, 23, 0.45)',
          padding: dockCollapsed ? '8px 14px' : '12px 16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 600 }}>
            <Camera size={15} aria-hidden="true" />
            <span>3D Space Controls · Drag to orbit · Scroll to zoom</span>
          </div>
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            aria-expanded={!dockCollapsed}
            aria-label={dockCollapsed ? 'Expand 3D controls' : 'Collapse 3D controls'}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#f8fafc',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: '8px',
              padding: '4px 8px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
              fontSize: '0.75rem',
            }}
          >
            {dockCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{dockCollapsed ? 'Controls' : 'Hide'}</span>
          </button>
        </div>

        {!dockCollapsed && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '14px',
              marginTop: '10px',
              paddingTop: '10px',
              borderTop: '1px solid rgba(255, 255, 255, 0.12)',
            }}
          >
            {/* Camera Presets */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginRight: '2px' }}>View</span>
              {cameraLabels.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handlePresetChange(item.key)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border:
                      preset === item.key
                        ? '1px solid #14b8a6'
                        : '1px solid rgba(255,255,255,0.16)',
                    background:
                      preset === item.key ? '#0d9488' : 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Event Setup Layout */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <LayoutGrid size={13} color="#94a3b8" aria-hidden="true" />
              {(['theatre', 'banquet', 'cocktail'] as LayoutMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleLayoutChange(mode)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                    border:
                      activeLayout === mode
                        ? '1px solid #f59e0b'
                        : '1px solid rgba(255,255,255,0.16)',
                    background:
                      activeLayout === mode ? '#b45309' : 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* Lighting Atmosphere */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <Sun size={13} color="#94a3b8" aria-hidden="true" />
              {(['daylight', 'golden', 'evening'] as LightingMood[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMoodChange(m)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                    border:
                      mood === m
                        ? '1px solid #38bdf8'
                        : '1px solid rgba(255,255,255,0.16)',
                    background: mood === m ? '#0369a1' : 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                  }}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Roof Cutaway Toggle */}
            <button
              type="button"
              onClick={handleRoofToggle}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: showRoof ? 'rgba(255, 255, 255, 0.08)' : '#334155',
                color: '#ffffff',
              }}
            >
              {showRoof ? <EyeOff size={13} /> : <Eye size={13} />}
              <span>{showRoof ? 'Hide Roof' : 'Show Roof'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
