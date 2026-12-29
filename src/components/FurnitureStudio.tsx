import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  MessageCircle,
  Orbit,
  RotateCcw,
  Ruler,
  ShoppingBag,
  Sun,
} from 'lucide-react';
import type {
  CameraPreset,
  FurnitureProduct,
  LightingMood,
  ProductConfiguration,
  ShopBrandConfig,
} from '../types';
import {
  FABRIC_FINISHES,
  FURNITURE_CATALOG,
  METAL_FINISHES,
  STONE_FINISHES,
  WOOD_FINISHES,
  buildWhatsAppUrl,
  calculateConfiguredPrice,
  calculateEmi,
  cmToFeetInches,
  estimateDeliveryByPincode,
  formatDimensionsText,
  formatInr,
  summarizeConfig,
} from '../data/catalog';
import { createMaterialLibrary, type MaterialLibrary } from '../three/proceduralTextures';
import {
  applyExplodeFactor,
  applyFinishesToModel,
  buildFurnitureModel,
  createDimensionGuides,
} from '../three/furnitureBuilders';
import {
  attachStudioEnvironment,
  createStudioRenderer,
  disposeObjectTree,
  isSoftwareGl,
  scheduleAfterDraw,
} from '../three/rendererUtils';

interface FurnitureStudioProps {
  product: FurnitureProduct;
  config: ProductConfiguration;
  brand: ShopBrandConfig;
  onSelectProduct: (product: FurnitureProduct) => void;
  onConfigChange: (config: ProductConfiguration) => void;
  onAddToBag: (product: FurnitureProduct, config: ProductConfiguration) => void;
  onOpenInPlanner: (product: FurnitureProduct, config: ProductConfiguration) => void;
}

const CAMERA_PRESETS: Record<CameraPreset, { label: string; pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { label: '3/4 Hero', pos: [2.7, 1.55, 2.9], target: [0, 0.36, 0] },
  front: { label: 'Front', pos: [0, 0.95, 3.3], target: [0, 0.38, 0] },
  side: { label: 'Side', pos: [3.2, 0.9, 0.15], target: [0, 0.38, 0] },
  top: { label: 'Plan', pos: [0, 4.1, 0.45], target: [0, 0.15, 0] },
  detail: { label: 'Detail', pos: [1.35, 0.95, 1.35], target: [0.15, 0.34, 0.1] },
};

const LIGHTING_CONFIGS: Record<
  LightingMood,
  {
    label: string;
    bg: number;
    fog: number;
    keyColor: number;
    keyIntensity: number;
    keyPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    exposure: number;
    darkUi: boolean;
  }
> = {
  gallery: {
    label: 'Daylight',
    bg: 0xecece7,
    fog: 0xecece7,
    keyColor: 0xfff5e4,
    keyIntensity: 2.35,
    keyPos: [4.5, 6.2, 4.2],
    hemiSky: 0xdce6f2,
    hemiGround: 0xa69b8d,
    hemiIntensity: 1.15,
    rimColor: 0xffffff,
    rimIntensity: 0.75,
    exposure: 1.04,
    darkUi: false,
  },
  golden: {
    label: 'Golden Hour',
    bg: 0xe4dace,
    fog: 0xe4dace,
    keyColor: 0xffc785,
    keyIntensity: 2.65,
    keyPos: [5.5, 2.8, 3.2],
    hemiSky: 0xf4dec4,
    hemiGround: 0x7b6550,
    hemiIntensity: 0.92,
    rimColor: 0xffdfb8,
    rimIntensity: 0.85,
    exposure: 1.08,
    darkUi: false,
  },
  evening: {
    label: 'Evening',
    bg: 0x1d1f21,
    fog: 0x1d1f21,
    keyColor: 0xffcfa0,
    keyIntensity: 2.2,
    keyPos: [3.2, 4.5, 3.4],
    hemiSky: 0x455162,
    hemiGround: 0x26211c,
    hemiIntensity: 0.65,
    rimColor: 0x9bb7d4,
    rimIntensity: 1.1,
    exposure: 1.16,
    darkUi: true,
  },
};

export function FurnitureStudio({
  product,
  config,
  brand,
  onSelectProduct,
  onConfigChange,
  onAddToBag,
  onOpenInPlanner,
}: FurnitureStudioProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [explodeTarget, setExplodeTarget] = useState(0);
  const [lightingMood, setLightingMood] = useState<LightingMood>('gallery');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [showDimensions, setShowDimensions] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(false);

  // Commerce helper state
  const [emiMonths, setEmiMonths] = useState<number>(12);
  const [pincode, setPincode] = useState('560038');
  const [checkedPincode, setCheckedPincode] = useState('560038');

  // Mutable refs for stable Three.js lifecycle
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mats: MaterialLibrary;
    keyLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    rimLight: THREE.DirectionalLight;
    floorMesh: THREE.Mesh;
    shadowMesh: THREE.Mesh;
    modelGroup: THREE.Group | null;
    dimGroup: THREE.Group | null;
    currentProductId: string;
    explodeCurrent: number;
    explodeTarget: number;
    camGoalPos: THREE.Vector3 | null;
    camGoalTarget: THREE.Vector3 | null;
    requestRender: () => void;
    snapshot: () => string | null;
  } | null>(null);

  const productRef = useRef(product);
  const configRef = useRef(config);
  const explodeTargetRef = useRef(explodeTarget);
  const showDimRef = useRef(showDimensions);
  const autoRotateRef = useRef(autoRotate);

  productRef.current = product;
  configRef.current = config;
  explodeTargetRef.current = explodeTarget;
  showDimRef.current = showDimensions;
  autoRotateRef.current = autoRotate;

  const finalPrice = useMemo(
    () => calculateConfiguredPrice(product, config),
    [product, config],
  );
  const configSummary = useMemo(
    () => summarizeConfig(product, config),
    [product, config],
  );
  const monthlyEmi = useMemo(
    () => calculateEmi(finalPrice, emiMonths, 10.5),
    [finalPrice, emiMonths],
  );
  const deliveryInfo = useMemo(
    () => estimateDeliveryByPincode(checkedPincode),
    [checkedPincode],
  );

  const quoteMessage = useMemo(() => {
    return [
      `Hello ${brand.shopName},`,
      `I would like a quote for:`,
      `• ${product.name}`,
      `• Finishes: ${configSummary}`,
      `• Dimensions: ${formatDimensionsText(product.dimensions)}`,
      `• Estimated Price: ${formatInr(finalPrice)} (excl. GST)`,
      `• EMI Estimate: ${formatInr(monthlyEmi)}/mo for ${emiMonths} months`,
      checkedPincode ? `• Delivery Pincode: ${checkedPincode}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [brand.shopName, product, configSummary, finalPrice, monthlyEmi, emiMonths, checkedPincode]);

  // Mount Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = createStudioRenderer(container);
    } catch {
      setWebglError(true);
      return;
    }

    const scene = new THREE.Scene();
    const initialLight = LIGHTING_CONFIGS.gallery;
    scene.background = new THREE.Color(initialLight.bg);
    scene.fog = new THREE.Fog(initialLight.fog, 7.5, 18);

    const envTex = attachStudioEnvironment(renderer, scene);
    const mats = createMaterialLibrary(renderer);

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.4;
    controls.maxDistance = 7.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    // 3-point warm/cool studio rig (≤ 3 shadow casters: 1 key caster)
    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSky,
      initialLight.hemiGround,
      initialLight.hemiIntensity,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(initialLight.keyColor, initialLight.keyIntensity);
    keyLight.position.set(...initialLight.keyPos);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.4;
    keyLight.shadow.camera.right = 3.4;
    keyLight.shadow.camera.top = 3.4;
    keyLight.shadow.camera.bottom = -3.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initialLight.rimColor, initialLight.rimIntensity);
    rimLight.position.set(-4.0, 3.2, -3.5);
    scene.add(rimLight);

    // Subtle elongated studio softbox highlights (GPU only)
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xfffcf5, 2.2, 4.5, 1.8);
      softbox.position.set(-2.6, 3.8, 2.5);
      softbox.lookAt(0, 0.4, 0);
      scene.add(softbox);
    }

    // Seamless gallery floor cyclorama
    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: initialLight.bg,
      roughness: 0.94,
      metalness: 0.0,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Soft radial contact shadow plane directly beneath furniture
    const shadowGeo = new THREE.PlaneGeometry(3.4, 2.4);
    const shadowMesh = new THREE.Mesh(shadowGeo, mats.matteShadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.003;
    scene.add(shadowMesh);

    // Initial furniture model
    const initialModel = buildFurnitureModel(productRef.current.id, mats, configRef.current);
    scene.add(initialModel);

    const initialDims = createDimensionGuides(productRef.current.dimensions);
    initialDims.visible = showDimRef.current;
    scene.add(initialDims);

    // On-demand coalesced render scheduler
    let frameId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let unmounted = false;
    let lastTime = performance.now();

    const clearPending = () => {
      if (frameId) cancelAnimationFrame(frameId);
      if (timerId) window.clearTimeout(timerId);
      frameId = 0;
      timerId = 0;
    };

    const requestRender = () => {
      if (unmounted) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (unmounted) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.08);
        lastTime = now;

        const state = sceneRef.current;
        let needsAnother = false;

        if (state) {
          // Damped exploded view interpolation
          const diff = Math.abs(state.explodeCurrent - state.explodeTarget);
          if (diff > 0.001) {
            state.explodeCurrent = THREE.MathUtils.damp(
              state.explodeCurrent,
              state.explodeTarget,
              8.5,
              dt,
            );
            if (Math.abs(state.explodeCurrent - state.explodeTarget) <= 0.001) {
              state.explodeCurrent = state.explodeTarget;
            }
            if (state.modelGroup) {
              applyExplodeFactor(state.modelGroup, state.explodeCurrent);
            }
            needsAnother = true;
          }

          // Smooth camera preset glide
          if (state.camGoalPos && state.camGoalTarget) {
            const pDist = state.camera.position.distanceTo(state.camGoalPos);
            const tDist = state.controls.target.distanceTo(state.camGoalTarget);
            if (pDist > 0.015 || tDist > 0.01) {
              const alpha = isSoftwareGl ? 1 : 1 - Math.exp(-7.5 * dt);
              state.camera.position.lerp(state.camGoalPos, alpha);
              state.controls.target.lerp(state.camGoalTarget, alpha);
              if (!isSoftwareGl) needsAnother = true;
            }
            if (
              state.camera.position.distanceTo(state.camGoalPos) <= 0.02 &&
              state.controls.target.distanceTo(state.camGoalTarget) <= 0.015
            ) {
              state.camera.position.copy(state.camGoalPos);
              state.controls.target.copy(state.camGoalTarget);
              state.camGoalPos = null;
              state.camGoalTarget = null;
            }
          }
        }

        if (state && autoRotateRef.current && !isSoftwareGl) {
          state.controls.autoRotate = true;
          state.controls.autoRotateSpeed = 1.2;
          needsAnother = true;
        } else if (state) {
          state.controls.autoRotate = false;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!unmounted && (renderDirty || needsAnother)) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          scheduleAfterDraw(renderer, done, (id) => {
            timerId = id;
          });
        } else {
          done();
        }
      });
    };

    const snapshot = () => {
      renderer.render(scene, camera);
      try {
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    };

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      mats,
      keyLight,
      hemiLight,
      rimLight,
      floorMesh,
      shadowMesh,
      modelGroup: initialModel,
      dimGroup: initialDims,
      currentProductId: productRef.current.id,
      explodeCurrent: 0,
      explodeTarget: explodeTargetRef.current,
      camGoalPos: null,
      camGoalTarget: null,
      requestRender,
      snapshot,
    };

    // Cancel camera glide when user interacts manually
    const onControlStart = () => {
      if (sceneRef.current) {
        sceneRef.current.camGoalPos = null;
        sceneRef.current.camGoalTarget = null;
      }
    };
    const onControlChange = () => requestRender();
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // WebGL context safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      clearPending();
    };
    const onContextRestored = () => requestRender();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!container || unmounted) return;
      const rw = Math.max(container.clientWidth, 1);
      const rh = Math.max(container.clientHeight, 1);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      unmounted = true;
      clearPending();
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      if (sceneRef.current?.modelGroup) disposeObjectTree(sceneRef.current.modelGroup);
      if (sceneRef.current?.dimGroup) disposeObjectTree(sceneRef.current.dimGroup);
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  // Swap furniture model when selected product changes
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    if (st.currentProductId !== product.id) {
      if (st.modelGroup) {
        st.scene.remove(st.modelGroup);
        disposeObjectTree(st.modelGroup);
      }
      if (st.dimGroup) {
        st.scene.remove(st.dimGroup);
        disposeObjectTree(st.dimGroup);
      }

      const nextModel = buildFurnitureModel(product.id, st.mats, config);
      st.scene.add(nextModel);
      st.modelGroup = nextModel;

      // Update contact shadow size to match product footprint
      st.shadowMesh.scale.set(
        Math.max(0.6, product.dimensions.modelWidthM / 2.2),
        Math.max(0.6, product.dimensions.modelDepthM / 1.15),
        1,
      );

      const nextDims = createDimensionGuides(product.dimensions);
      nextDims.visible = showDimensions;
      st.scene.add(nextDims);
      st.dimGroup = nextDims;

      st.currentProductId = product.id;
      st.explodeCurrent = 0;
      st.explodeTarget = 0;
      setExplodeTarget(0);

      // Frame comfortably for the piece size
      const scaleDist = Math.max(2.1, Math.max(product.dimensions.modelWidthM, product.dimensions.modelDepthM) * 1.48);
      st.camGoalPos = new THREE.Vector3(scaleDist * 0.82, scaleDist * 0.5, scaleDist * 0.88);
      st.camGoalTarget = new THREE.Vector3(0, product.dimensions.modelHeightM * 0.44, 0);
      setCameraPreset('hero');
      st.requestRender();
    }
  }, [product, config, showDimensions]);

  // Apply material finish swaps cleanly without rebuilding geometry
  useEffect(() => {
    const st = sceneRef.current;
    if (!st || !st.modelGroup) return;
    applyFinishesToModel(st.modelGroup, st.mats, config);
    st.requestRender();
  }, [config]);

  // Sync explode target
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    st.explodeTarget = explodeTarget;
    st.requestRender();
  }, [explodeTarget]);

  // Sync dimension guide visibility
  useEffect(() => {
    const st = sceneRef.current;
    if (!st || !st.dimGroup) return;
    st.dimGroup.visible = showDimensions;
    st.requestRender();
  }, [showDimensions]);

  // Trigger render loop when turntable auto-rotate toggles
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    st.requestRender();
  }, [autoRotate]);

  // Apply lighting mood transitions
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    const preset = LIGHTING_CONFIGS[lightingMood];
    st.scene.background = new THREE.Color(preset.bg);
    if (st.scene.fog instanceof THREE.Fog) {
      st.scene.fog.color.setHex(preset.fog);
    }
    st.keyLight.color.setHex(preset.keyColor);
    st.keyLight.intensity = preset.keyIntensity;
    st.keyLight.position.set(...preset.keyPos);
    st.hemiLight.color.setHex(preset.hemiSky);
    st.hemiLight.groundColor.setHex(preset.hemiGround);
    st.hemiLight.intensity = preset.hemiIntensity;
    st.rimLight.color.setHex(preset.rimColor);
    st.rimLight.intensity = preset.rimIntensity;
    st.renderer.toneMappingExposure = preset.exposure;
    (st.floorMesh.material as THREE.MeshStandardMaterial).color.setHex(preset.bg);
    st.requestRender();
  }, [lightingMood]);

  // Keyboard shortcut H to toggle dock Zen mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const triggerCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    const st = sceneRef.current;
    if (!st) return;
    const p = CAMERA_PRESETS[preset];
    const scale = Math.max(0.75, Math.max(product.dimensions.modelWidthM, product.dimensions.modelDepthM) / 2.2);
    st.camGoalPos = new THREE.Vector3(p.pos[0] * scale, p.pos[1] * Math.max(0.85, scale * 0.9), p.pos[2] * scale);
    st.camGoalTarget = new THREE.Vector3(p.target[0], product.dimensions.modelHeightM * 0.44, p.target[2]);
    st.requestRender();
  };

  const handleSnapshot = () => {
    const url = sceneRef.current?.snapshot();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${product.id}-${config.wood}.png`;
    a.click();
  };

  const handleAdd = () => {
    onAddToBag(product, config);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  const handleCopyQuote = () => {
    navigator.clipboard?.writeText(quoteMessage).catch(() => {});
    setCopiedQuote(true);
    window.setTimeout(() => setCopiedQuote(false), 1800);
  };

  const isDarkStage = LIGHTING_CONFIGS[lightingMood].darkUi;

  return (
    <section id="studio" className="w-full py-16 md:py-24 px-5 md:px-10 lg:px-14 max-w-[1440px] mx-auto">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs tracking-wide text-[#5A5955] mb-2">Interactive 3D Configurator</p>
          <h2 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716] leading-[1.08]">
            Inspect every grain &amp; joint in 3D
          </h2>
        </div>

        {/* Product Switcher Strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1 max-w-full lg:max-w-[680px]">
          {FURNITURE_CATALOG.map((item) => {
            const active = item.id === product.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProduct(item)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[#ECECE7] text-[#3E3D3A] hover:bg-[#E1E1DB]'
                }`}
              >
                {item.name.split(' ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Unobstructed 3D Viewport + Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 3D Canvas Viewport (8 cols) */}
        <div
          className={`lg:col-span-8 relative rounded-xl overflow-hidden border border-black/10 min-h-[440px] lg:min-h-[620px] ${
            isDarkStage ? 'bg-[#1D1F21]' : 'bg-[#ECECE7]'
          }`}
        >
          {/* Isolated WebGL Mount Container */}
          <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

          {webglError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center bg-[#ECECE7]">
              <p className="font-display text-2xl text-[#171716] mb-2">3D Studio Unavailable</p>
              <p className="text-sm text-[#5A5955] max-w-sm">
                WebGL is disabled in this browser context. You can still configure finishes and request a quote.
              </p>
            </div>
          )}

          {/* Minimal top-left piece label */}
          <div
            className={`absolute top-4 left-4 z-10 pointer-events-none select-none px-3.5 py-2 rounded-lg border ${
              isDarkStage
                ? 'bg-[#171716]/85 border-white/15 text-[#F5F5F2]'
                : 'bg-[#F5F5F2]/92 border-black/10 text-[#171716]'
            }`}
          >
            <div className="text-xs font-medium">{product.name}</div>
            <div
              className={`text-[11px] font-mono-spec mt-0.5 ${
                isDarkStage ? 'text-[#B8B6AF]' : 'text-[#5A5955]'
              }`}
            >
              {product.dimensions.widthCm} × {product.dimensions.depthCm} × {product.dimensions.heightCm} cm
              {' · '}
              {cmToFeetInches(product.dimensions.widthCm)} wide
            </div>
          </div>

          {/* Collapsible Bottom Control Dock (Zero backdrop-filter over WebGL) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[calc(100%-24px)] max-w-[780px] flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              title="Toggle Studio Controls (H)"
              className={`mb-1.5 px-3 py-1 text-[11px] font-medium rounded-t-md border border-b-0 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isDarkStage
                  ? 'bg-[#1E2022] border-white/15 text-[#D8D6CF] hover:bg-[#2A2D30]'
                  : 'bg-[#F7F7F4] border-black/12 text-[#3A3936] hover:bg-white'
              }`}
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
            </button>

            {!dockCollapsed && (
              <div
                className={`w-full rounded-xl border px-3.5 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-3 ${
                  isDarkStage
                    ? 'bg-[#191B1D] border-white/15 text-[#F5F5F2]'
                    : 'bg-[#F7F7F4] border-black/12 text-[#171716]'
                }`}
              >
                {/* Camera Presets */}
                <div className="flex items-center gap-1">
                  {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => triggerCameraPreset(p)}
                      className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        cameraPreset === p
                          ? 'bg-[var(--accent)] text-white'
                          : isDarkStage
                          ? 'text-[#C8C6BF] hover:bg-white/10'
                          : 'text-[#4A4945] hover:bg-black/6'
                      }`}
                    >
                      {CAMERA_PRESETS[p].label}
                    </button>
                  ))}
                </div>

                {/* Exploded Joinery Slider */}
                <div className="flex items-center gap-2 min-w-[140px]">
                  <Layers className="w-3.5 h-3.5 opacity-70 shrink-0" />
                  <span className="text-[11px] font-medium whitespace-nowrap">Explode</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={explodeTarget}
                    onChange={(e) => setExplodeTarget(parseFloat(e.target.value))}
                    aria-label="Exploded joinery view"
                    className={`studio-slider w-20 ${isDarkStage ? 'studio-slider-dark' : ''}`}
                  />
                </div>

                {/* Lighting & Tools */}
                <div className="flex items-center gap-1.5">
                  <div className={`flex items-center gap-0.5 p-0.5 rounded-md ${isDarkStage ? 'bg-white/10' : 'bg-black/6'}`}>
                    {(Object.keys(LIGHTING_CONFIGS) as LightingMood[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setLightingMood(m)}
                        title={`Lighting: ${LIGHTING_CONFIGS[m].label}`}
                        className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                          lightingMood === m
                            ? isDarkStage
                              ? 'bg-[#F5F5F2] text-[#171716]'
                              : 'bg-white text-[#171716] shadow-xs'
                            : isDarkStage
                            ? 'text-[#C8C6BF]'
                            : 'text-[#4A4945]'
                        }`}
                      >
                        {m === 'gallery' && <Sun className="w-3 h-3" />}
                        {LIGHTING_CONFIGS[m].label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setAutoRotate((v) => !v)}
                    title="Turntable auto-rotate for showroom display"
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                      autoRotate
                        ? 'bg-[var(--accent)] border-transparent text-white'
                        : isDarkStage
                        ? 'border-white/15 text-[#D8D6CF] hover:bg-white/10'
                        : 'border-black/12 text-[#3A3936] hover:bg-black/6'
                    }`}
                  >
                    <Orbit className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDimensions((d) => !d)}
                    title="Toggle dimensions"
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                      showDimensions
                        ? 'bg-[var(--accent)] border-transparent text-white'
                        : isDarkStage
                        ? 'border-white/15 text-[#D8D6CF] hover:bg-white/10'
                        : 'border-black/12 text-[#3A3936] hover:bg-black/6'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleSnapshot}
                    title="Save 3D Snapshot PNG"
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                      isDarkStage
                        ? 'border-white/15 text-[#D8D6CF] hover:bg-white/10'
                        : 'border-black/12 text-[#3A3936] hover:bg-black/6'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setExplodeTarget(0);
                      triggerCameraPreset('hero');
                    }}
                    title="Reset view"
                    className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                      isDarkStage
                        ? 'border-white/15 text-[#D8D6CF] hover:bg-white/10'
                        : 'border-black/12 text-[#3A3936] hover:bg-black/6'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contiguous Configurator & Purchase Panel (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-black/10 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Product Identity & Price */}
            <div className="border-b border-black/8 pb-4">
              <div className="text-xs text-[#5A5955] mb-1">
                {product.series} · {product.stockNote} · {product.leadTime}
              </div>
              <h3 className="font-display text-3xl font-medium text-[#171716] leading-tight">
                {product.name}
              </h3>
              <div className="flex items-baseline gap-3 mt-2">
                <span className="text-2xl font-semibold text-[#171716] tabular-nums">
                  {formatInr(finalPrice)}
                </span>
                <span className="text-xs text-[#5A5955]">
                  Excl. 18% GST · {product.warranty}
                </span>
              </div>
              <p className="text-xs text-[#5A5955] leading-relaxed mt-2.5">
                {product.shortDesc}
              </p>
            </div>

            {/* Finish Swatches */}
            <div className="space-y-4">
              {product.configurableLayers.includes('wood') && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#171716]">Timber Finish</span>
                    <span className="text-[#5A5955]">
                      {WOOD_FINISHES.find((w) => w.id === config.wood)?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {WOOD_FINISHES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onConfigChange({ ...config, wood: opt.id })}
                        title={`${opt.name} (${opt.priceDelta >= 0 ? '+' : ''}${formatInr(opt.priceDelta)})`}
                        className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          config.wood === opt.id
                            ? 'border-[var(--accent)] scale-105 ring-2 ring-[var(--accent)]/20'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: opt.swatch }}
                        aria-label={`Select timber finish ${opt.name}`}
                      >
                        {config.wood === opt.id && (
                          <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.configurableLayers.includes('fabric') && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#171716]">Upholstery</span>
                    <span className="text-[#5A5955]">
                      {FABRIC_FINISHES.find((f) => f.id === config.fabric)?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {FABRIC_FINISHES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onConfigChange({ ...config, fabric: opt.id })}
                        title={`${opt.name} (${opt.priceDelta >= 0 ? '+' : ''}${formatInr(opt.priceDelta)})`}
                        className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          config.fabric === opt.id
                            ? 'border-[var(--accent)] scale-105 ring-2 ring-[var(--accent)]/20'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: opt.swatch }}
                        aria-label={`Select upholstery ${opt.name}`}
                      >
                        {config.fabric === opt.id && (
                          <Check
                            className={`w-3.5 h-3.5 ${
                              opt.id === 'ivory-boucle' || opt.id === 'oat-linen'
                                ? 'text-[#171716]'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.configurableLayers.includes('stone') && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#171716]">Stone Surface</span>
                    <span className="text-[#5A5955]">
                      {STONE_FINISHES.find((s) => s.id === config.stone)?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {STONE_FINISHES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onConfigChange({ ...config, stone: opt.id })}
                        title={`${opt.name} (${opt.priceDelta >= 0 ? '+' : ''}${formatInr(opt.priceDelta)})`}
                        className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          config.stone === opt.id
                            ? 'border-[var(--accent)] scale-105 ring-2 ring-[var(--accent)]/20'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: opt.swatch }}
                        aria-label={`Select stone ${opt.name}`}
                      >
                        {config.stone === opt.id && (
                          <Check
                            className={`w-3.5 h-3.5 ${
                              opt.id === 'nero-marquina' ? 'text-white' : 'text-[#171716]'
                            }`}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.configurableLayers.includes('metal') && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-[#171716]">Hardware &amp; Metal</span>
                    <span className="text-[#5A5955]">
                      {METAL_FINISHES.find((m) => m.id === config.metal)?.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {METAL_FINISHES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onConfigChange({ ...config, metal: opt.id })}
                        title={`${opt.name} (${opt.priceDelta >= 0 ? '+' : ''}${formatInr(opt.priceDelta)})`}
                        className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          config.metal === opt.id
                            ? 'border-[var(--accent)] scale-105 ring-2 ring-[var(--accent)]/20'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: opt.swatch }}
                        aria-label={`Select metal ${opt.name}`}
                      >
                        {config.metal === opt.id && (
                          <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Instant EMI Estimator */}
            <div className="pt-3 border-t border-black/8">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-[#171716]">Monthly EMI Option</span>
                <span className="font-mono-spec text-[#171716] font-medium">
                  {formatInr(monthlyEmi)} / mo
                </span>
              </div>
              <div className="flex items-center gap-1">
                {[3, 6, 9, 12, 18, 24].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEmiMonths(m)}
                    className={`flex-1 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer tabular-nums ${
                      emiMonths === m
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'bg-[#F5F5F2] text-[#5A5955] hover:bg-[#ECECE7]'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            {/* Pincode Delivery Check */}
            <div className="pt-3 border-t border-black/8">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit pincode"
                  aria-label="Delivery pincode"
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-[#F5F5F2] border border-black/10 rounded-md focus:outline-none focus:border-[var(--accent)] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setCheckedPincode(pincode)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#ECECE7] text-[#171716] rounded-md hover:bg-[#E1E1DB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Check
                </button>
              </div>
              {deliveryInfo.valid ? (
                <p className="text-[11px] text-[#4B5E57] mt-1.5">
                  {deliveryInfo.region} · {deliveryInfo.window} · COD eligible
                </p>
              ) : (
                <p className="text-[11px] text-[#9A4B3D] mt-1.5">
                  Enter a valid 6-digit Indian pincode to check delivery.
                </p>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleAdd}
              className="w-full py-3 px-4 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  Added to Bag
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  Add to Bag · {formatInr(finalPrice)}
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenInPlanner(product, config)}
                className="py-2.5 px-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Try in Room 3D
              </button>
              <a
                href={buildWhatsAppUrl(brand.whatsappNumber, quoteMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Quote
              </a>
            </div>

            <button
              type="button"
              onClick={handleCopyQuote}
              className="w-full py-1.5 text-[11px] text-[#5A5955] hover:text-[#171716] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedQuote ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copiedQuote ? 'Quote copied to clipboard' : 'Copy formatted quote for customer'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
