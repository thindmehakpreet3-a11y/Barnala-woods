import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Copy,
  MessageCircle,
  Plus,
  RotateCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  FurnitureId,
  ProductConfiguration,
  RoomFloorId,
  RoomPlacement,
  RoomSizeId,
  RoomWallId,
  ShopBrandConfig,
} from '../types';
import {
  FABRIC_FINISHES,
  FURNITURE_CATALOG,
  ROOM_FLOORS,
  ROOM_SIZES,
  ROOM_WALLS,
  STONE_FINISHES,
  WOOD_FINISHES,
  buildWhatsAppUrl,
  calculateConfiguredPrice,
  formatInr,
  summarizeConfig,
} from '../data/catalog';
import { createMaterialLibrary, type MaterialLibrary } from '../three/proceduralTextures';
import { applyFinishesToModel, buildFurnitureModel } from '../three/furnitureBuilders';
import {
  attachStudioEnvironment,
  createStudioRenderer,
  disposeObjectTree,
  isSoftwareGl,
  scheduleAfterDraw,
} from '../three/rendererUtils';

interface RoomPlannerProps {
  brand: ShopBrandConfig;
  initialRoomItem?: { productId: FurnitureId; config: ProductConfiguration } | null;
  onAddRoomToBag: (items: RoomPlacement[]) => void;
}

const DEFAULT_PLACEMENTS: RoomPlacement[] = [
  {
    uid: 'p-sofa',
    productId: 'deccan-sofa',
    x: 0,
    z: -1.35,
    rotationY: 0,
    config: { wood: 'walnut', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'carrara-marble' },
  },
  {
    uid: 'p-coffee',
    productId: 'kaveri-coffee-table',
    x: 0,
    z: -0.05,
    rotationY: 0,
    config: { wood: 'walnut', fabric: 'ivory-boucle', metal: 'brushed-brass', stone: 'warm-travertine' },
  },
  {
    uid: 'p-chair',
    productId: 'malabar-chair',
    x: 1.55,
    z: 0.35,
    rotationY: -Math.PI * 0.68,
    config: { wood: 'teak', fabric: 'cognac-leather', metal: 'brushed-brass', stone: 'carrara-marble' },
  },
  {
    uid: 'p-credenza',
    productId: 'aravalli-credenza',
    x: -1.95,
    z: -0.25,
    rotationY: Math.PI / 2,
    config: { wood: 'walnut', fabric: 'oat-linen', metal: 'brushed-brass', stone: 'carrara-marble' },
  },
];

export function RoomPlanner({ brand, initialRoomItem, onAddRoomToBag }: RoomPlannerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [roomSize, setRoomSize] = useState<RoomSizeId>('standard');
  const [floorId, setFloorId] = useState<RoomFloorId>('herringbone-oak');
  const [wallId, setWallId] = useState<RoomWallId>('gallery-chalk');
  const [placements, setPlacements] = useState<RoomPlacement[]>(DEFAULT_PLACEMENTS);
  const [selectedUid, setSelectedUid] = useState<string | null>('p-sofa');
  const [addedRoomFeedback, setAddedRoomFeedback] = useState(false);

  // Add item passed from 3D Studio if any
  const handledInitialRef = useRef<string | null>(null);
  useEffect(() => {
    if (!initialRoomItem) return;
    const sig = `${initialRoomItem.productId}-${JSON.stringify(initialRoomItem.config)}`;
    if (handledInitialRef.current === sig) return;
    handledInitialRef.current = sig;
    const uid = `p-${Date.now()}`;
    setPlacements((prev) => [
      ...prev,
      {
        uid,
        productId: initialRoomItem.productId,
        x: 0.25,
        z: 1.15,
        rotationY: 0,
        config: initialRoomItem.config,
      },
    ]);
    setSelectedUid(uid);
  }, [initialRoomItem]);

  const placementsRef = useRef(placements);
  const selectedUidRef = useRef(selectedUid);
  const roomSizeRef = useRef(roomSize);
  placementsRef.current = placements;
  selectedUidRef.current = selectedUid;
  roomSizeRef.current = roomSize;

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    mats: MaterialLibrary;
    roomGroup: THREE.Group;
    furnitureRoot: THREE.Group;
    selectionRing: THREE.Mesh;
    floorPlaneMesh: THREE.Mesh;
    modelMap: Map<string, THREE.Group>;
    requestRender: () => void;
    rebuildRoomShell: (sizeId: RoomSizeId, fId: RoomFloorId, wId: RoomWallId) => void;
  } | null>(null);

  const selectedPlacement = useMemo(
    () => placements.find((p) => p.uid === selectedUid) ?? null,
    [placements, selectedUid],
  );
  const selectedProduct = useMemo(
    () => (selectedPlacement ? FURNITURE_CATALOG.find((c) => c.id === selectedPlacement.productId) ?? null : null),
    [selectedPlacement],
  );

  const roomTotalPrice = useMemo(() => {
    return placements.reduce((sum, item) => {
      const prod = FURNITURE_CATALOG.find((p) => p.id === item.productId);
      if (!prod) return sum;
      return sum + calculateConfiguredPrice(prod, item.config);
    }, 0);
  }, [placements]);

  const roomWhatsAppMsg = useMemo(() => {
    const dims = ROOM_SIZES[roomSize];
    const lines = placements.map((p, i) => {
      const prod = FURNITURE_CATALOG.find((c) => c.id === p.productId);
      if (!prod) return '';
      return `${i + 1}. ${prod.name} (${summarizeConfig(prod, p.config)}) — ${formatInr(calculateConfiguredPrice(prod, p.config))}`;
    });
    return [
      `Hello ${brand.shopName},`,
      `I designed a room layout in your 3D Room Planner:`,
      `Room Size: ${dims.label} (${dims.feetLabel})`,
      ...lines,
      `Estimated Package Total: ${formatInr(roomTotalPrice)} (excl. GST)`,
    ].join('\n');
  }, [brand.shopName, roomSize, placements, roomTotalPrice]);

  // Mount Three.js Room Scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = createStudioRenderer(container);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6e6e0);
    scene.fog = new THREE.Fog(0xe6e6e0, 12, 26);

    const envTex = attachStudioEnvironment(renderer, scene);
    const mats = createMaterialLibrary(renderer);

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      50,
    );
    camera.position.set(5.4, 4.4, 5.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.45, -0.2);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    const hemi = new THREE.HemisphereLight(0xf3f6fa, 0x998e7f, 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e0, 2.1);
    key.position.set(6, 9, 5);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -5;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xdbe5f4, 0.7);
    fill.position.set(-5, 4, 4);
    scene.add(fill);

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const furnitureRoot = new THREE.Group();
    scene.add(furnitureRoot);

    // Subtle brass selection ring on floor
    const ringGeo = new THREE.RingGeometry(0.75, 0.80, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1f3a34,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.016;
    selectionRing.visible = false;
    scene.add(selectionRing);

    // Invisible floor raycast plane for dragging
    const floorPlaneGeo = new THREE.PlaneGeometry(18, 18);
    const floorPlaneMat = new THREE.MeshBasicMaterial({ visible: false });
    const floorPlaneMesh = new THREE.Mesh(floorPlaneGeo, floorPlaneMat);
    floorPlaneMesh.rotation.x = -Math.PI / 2;
    scene.add(floorPlaneMesh);

    const modelMap = new Map<string, THREE.Group>();

    const rebuildRoomShell = (sId: RoomSizeId, fId: RoomFloorId, wId: RoomWallId) => {
      while (roomGroup.children.length > 0) {
        const ch = roomGroup.children[0];
        roomGroup.remove(ch);
        disposeObjectTree(ch);
      }

      const dims = ROOM_SIZES[sId];
      const W = dims.widthM;
      const D = dims.depthM;
      const H = 2.85;
      const wallHex = ROOM_WALLS.find((w) => w.id === wId)?.hex ?? '#EEEDE8';

      // Exterior slab base
      const slabMat = new THREE.MeshStandardMaterial({ color: 0xc8c7c1, roughness: 0.9 });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.36, 0.16, D + 0.36), slabMat);
      slab.position.set(0, -0.085, 0);
      slab.receiveShadow = true;
      roomGroup.add(slab);

      // Floor surface
      const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mats.floors[fId]);
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.position.y = 0.002;
      floorMesh.receiveShadow = true;
      roomGroup.add(floorMesh);

      // Subtle architectural rug center anchor
      const rugMat = new THREE.MeshStandardMaterial({
        color: 0xdcd7cc,
        roughness: 0.96,
        metalness: 0,
      });
      const rug = new THREE.Mesh(new THREE.BoxGeometry(Math.min(W * 0.62, 3.0), 0.012, Math.min(D * 0.44, 2.2)), rugMat);
      rug.position.set(0, 0.007, -0.45);
      rug.receiveShadow = true;
      roomGroup.add(rug);

      const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.92, metalness: 0 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0 });

      // Back wall
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.18, H, 0.16), wallMat);
      backWall.position.set(0, H / 2, -D / 2 - 0.08);
      backWall.receiveShadow = true;
      backWall.castShadow = true;
      roomGroup.add(backWall);

      // Left architectural wall with window cutout framing
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, H, D + 0.16), wallMat);
      leftWall.position.set(-W / 2 - 0.08, H / 2, -0.08);
      leftWall.receiveShadow = true;
      leftWall.castShadow = true;
      roomGroup.add(leftWall);

      // Minimalist framed artwork on back wall
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.6 });
      const artFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.04), frameMat);
      artFrame.position.set(0, 1.56, -D / 2 + 0.02);
      roomGroup.add(artFrame);
      const artCanvas = new THREE.Mesh(
        new THREE.PlaneGeometry(1.06, 0.74),
        new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.9 }),
      );
      artCanvas.position.set(0, 1.56, -D / 2 + 0.043);
      roomGroup.add(artCanvas);

      // Baseboard moldings
      const bbBack = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, 0.025), trimMat);
      bbBack.position.set(0, 0.05, -D / 2 + 0.012);
      roomGroup.add(bbBack);

      const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, D), trimMat);
      bbLeft.position.set(-W / 2 + 0.012, 0.05, 0);
      roomGroup.add(bbLeft);
    };

    rebuildRoomShell(roomSizeRef.current, 'herringbone-oak', 'gallery-chalk');

    // On-demand render scheduler
    let frameId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let unmounted = false;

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
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (!unmounted && renderDirty) requestRender();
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

    sceneRef.current = {
      scene,
      camera,
      renderer,
      controls,
      mats,
      roomGroup,
      furnitureRoot,
      selectionRing,
      floorPlaneMesh,
      modelMap,
      requestRender,
      rebuildRoomShell,
    };

    controls.addEventListener('change', requestRender);

    // Raycasting drag & click selection directly on the 3D floor plane
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragOffset = new THREE.Vector3();
    const hitPoint = new THREE.Vector3();
    let draggingUid: string | null = null;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findOwnerUid = (obj: THREE.Object3D | null): string | null => {
      let cur = obj;
      while (cur) {
        if (cur.userData && typeof cur.userData.placementUid === 'string') {
          return cur.userData.placementUid;
        }
        cur = cur.parent;
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(furnitureRoot.children, true);
      if (hits.length > 0) {
        const uid = findOwnerUid(hits[0].object);
        if (uid) {
          setSelectedUid(uid);
          draggingUid = uid;
          controls.enabled = false;
          const floorHits = raycaster.intersectObject(floorPlaneMesh);
          const model = modelMap.get(uid);
          if (floorHits.length > 0 && model) {
            dragOffset.copy(model.position).sub(floorHits[0].point);
          }
          renderer.domElement.style.cursor = 'grabbing';
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (!draggingUid) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const floorHits = raycaster.intersectObject(floorPlaneMesh);
      if (floorHits.length === 0) return;
      hitPoint.copy(floorHits[0].point).add(dragOffset);

      const dims = ROOM_SIZES[roomSizeRef.current];
      const maxX = dims.widthM / 2 - 0.45;
      const maxZ = dims.depthM / 2 - 0.45;
      const nx = THREE.MathUtils.clamp(hitPoint.x, -maxX, maxX);
      const nz = THREE.MathUtils.clamp(hitPoint.z, -maxZ, maxZ);

      const model = modelMap.get(draggingUid);
      if (model) {
        model.position.x = nx;
        model.position.z = nz;
        selectionRing.position.x = nx;
        selectionRing.position.z = nz;
        requestRender();
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (draggingUid) {
        const model = modelMap.get(draggingUid);
        const uid = draggingUid;
        draggingUid = null;
        controls.enabled = true;
        renderer.domElement.style.cursor = 'grab';
        if (model) {
          setPlacements((prev) =>
            prev.map((item) =>
              item.uid === uid
                ? {
                    ...item,
                    x: Math.round(model.position.x * 100) / 100,
                    z: Math.round(model.position.z * 100) / 100,
                  }
                : item,
            ),
          );
        }
      } else {
        const moveDist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
        if (moveDist < 4) {
          updatePointer(ev);
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(furnitureRoot.children, true);
          if (hits.length === 0) {
            setSelectedUid(null);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || unmounted) return;
      camera.aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(Math.max(container.clientWidth, 1), Math.max(container.clientHeight, 1));
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      unmounted = true;
      if (frameId) cancelAnimationFrame(frameId);
      if (timerId) window.clearTimeout(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      disposeObjectTree(roomGroup);
      disposeObjectTree(furnitureRoot);
      ringGeo.dispose();
      ringMat.dispose();
      floorPlaneGeo.dispose();
      floorPlaneMat.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  // Rebuild architectural shell when room size / floor / wall changes
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    st.rebuildRoomShell(roomSize, floorId, wallId);
    st.requestRender();
  }, [roomSize, floorId, wallId]);

  // Synchronize furniture models in 3D room
  useEffect(() => {
    const st = sceneRef.current;
    if (!st) return;
    const activeUids = new Set(placements.map((p) => p.uid));

    // Remove deleted items
    st.modelMap.forEach((group, uid) => {
      if (!activeUids.has(uid)) {
        st.furnitureRoot.remove(group);
        disposeObjectTree(group);
        st.modelMap.delete(uid);
      }
    });

    // Add or update placements
    placements.forEach((p) => {
      let model = st.modelMap.get(p.uid);
      if (!model) {
        model = buildFurnitureModel(p.productId, st.mats, p.config);
        model.userData.placementUid = p.uid;
        st.furnitureRoot.add(model);
        st.modelMap.set(p.uid, model);
      } else {
        applyFinishesToModel(model, st.mats, p.config);
      }
      model.position.set(p.x, 0, p.z);
      model.rotation.y = p.rotationY;
    });

    // Update selection ring
    const sel = placements.find((p) => p.uid === selectedUid);
    if (sel) {
      const prod = FURNITURE_CATALOG.find((c) => c.id === sel.productId);
      const rad = prod ? Math.max(prod.dimensions.modelWidthM, prod.dimensions.modelDepthM) * 0.62 : 0.8;
      st.selectionRing.visible = true;
      st.selectionRing.position.set(sel.x, 0.016, sel.z);
      st.selectionRing.scale.set(rad, rad, 1);
    } else {
      st.selectionRing.visible = false;
    }

    st.requestRender();
  }, [placements, selectedUid]);

  const handleAddPiece = (productId: FurnitureId) => {
    const prod = FURNITURE_CATALOG.find((c) => c.id === productId);
    if (!prod) return;
    const uid = `p-${Date.now()}-${Math.floor(Math.random() * 100)}`;
    const offset = (placements.length % 4) * 0.35 - 0.5;
    setPlacements((prev) => [
      ...prev,
      {
        uid,
        productId,
        x: offset,
        z: 0.75,
        rotationY: 0,
        config: { ...prod.defaultConfig },
      },
    ]);
    setSelectedUid(uid);
  };

  const handleRotateSelected = () => {
    if (!selectedUid) return;
    setPlacements((prev) =>
      prev.map((p) =>
        p.uid === selectedUid ? { ...p, rotationY: p.rotationY + Math.PI / 4 } : p,
      ),
    );
  };

  const handleDuplicateSelected = () => {
    if (!selectedPlacement) return;
    const uid = `p-${Date.now()}`;
    setPlacements((prev) => [
      ...prev,
      {
        ...selectedPlacement,
        uid,
        x: Math.min(selectedPlacement.x + 0.6, ROOM_SIZES[roomSize].widthM / 2 - 0.5),
        z: Math.min(selectedPlacement.z + 0.5, ROOM_SIZES[roomSize].depthM / 2 - 0.5),
      },
    ]);
    setSelectedUid(uid);
  };

  const handleDeleteSelected = () => {
    if (!selectedUid) return;
    setPlacements((prev) => prev.filter((p) => p.uid !== selectedUid));
    setSelectedUid(null);
  };

  const updateSelectedConfig = (patch: Partial<ProductConfiguration>) => {
    if (!selectedUid) return;
    setPlacements((prev) =>
      prev.map((p) => (p.uid === selectedUid ? { ...p, config: { ...p.config, ...patch } } : p)),
    );
  };

  const handleAddEntireRoom = () => {
    onAddRoomToBag(placements);
    setAddedRoomFeedback(true);
    window.setTimeout(() => setAddedRoomFeedback(false), 1800);
  };

  return (
    <section className="w-full py-12 md:py-16 px-5 md:px-10 lg:px-14 max-w-[1440px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs tracking-wide text-[#5A5955] mb-1.5">Interactive Spatial Studio</p>
          <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-[#171716]">
            3D Room Planner
          </h1>
          <p className="text-sm text-[#5A5955] mt-1.5">
            Click and drag any furniture piece across the floor to arrange your space.
          </p>
        </div>

        {/* Live Room Package Summary */}
        <div className="flex items-center gap-4 border border-black/10 bg-white rounded-lg px-4 py-2.5">
          <div>
            <div className="text-[11px] text-[#5A5955]">
              {placements.length} {placements.length === 1 ? 'piece' : 'pieces'} · {ROOM_SIZES[roomSize].feetLabel}
            </div>
            <div className="text-lg font-semibold text-[#171716] tabular-nums">
              {formatInr(roomTotalPrice)}
            </div>
          </div>
          <button
            type="button"
            disabled={placements.length === 0}
            onClick={handleAddEntireRoom}
            className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {addedRoomFeedback ? 'Room Added' : 'Add Room to Bag'}
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 3D Room Canvas */}
        <div className="lg:col-span-8 relative rounded-xl overflow-hidden border border-black/10 bg-[#E6E6E0] min-h-[480px] lg:min-h-[640px]">
          <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab" />

          {/* Compact bottom room style strip (No backdrop-filter over WebGL) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[calc(100%-24px)] max-w-[740px] bg-[#F7F7F4] border border-black/12 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {(Object.keys(ROOM_SIZES) as RoomSizeId[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRoomSize(s)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    roomSize === s ? 'bg-[var(--accent)] text-white' : 'text-[#4A4945] hover:bg-black/6'
                  }`}
                >
                  {ROOM_SIZES[s].feetLabel}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#5A5955]">Floor</span>
              {ROOM_FLOORS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  title={f.name}
                  onClick={() => setFloorId(f.id)}
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                    floorId === f.id ? 'border-[var(--accent)] scale-110' : 'border-black/15'
                  }`}
                  style={{ backgroundColor: f.swatch }}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#5A5955]">Wall</span>
              {ROOM_WALLS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  title={w.name}
                  onClick={() => setWallId(w.id)}
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                    wallId === w.id ? 'border-[var(--accent)] scale-110' : 'border-black/15'
                  }`}
                  style={{ backgroundColor: w.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Controls Sidebar */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-black/10 p-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* Add Furniture to Room */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-xs font-semibold text-[#171716]">Add Furniture</h2>
                <span className="text-[11px] text-[#787670] tabular-nums">{FURNITURE_CATALOG.length} 3D pieces</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                {FURNITURE_CATALOG.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAddPiece(item.id)}
                    className="px-2.5 py-2 text-left bg-[#F5F5F2] hover:bg-[#ECECE7] rounded-md transition-colors flex items-center justify-between gap-1 cursor-pointer"
                  >
                    <span className="text-[11px] font-medium text-[#171716] truncate">
                      {item.name.split(' ')[0]} {item.name.split(' ')[1]}
                    </span>
                    <Plus className="w-3.5 h-3.5 text-[#5A5955] shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Piece Inspector */}
            <div className="pt-4 border-t border-black/8">
              <h2 className="text-xs font-semibold text-[#171716] mb-2.5">Selected Piece</h2>
              {selectedPlacement && selectedProduct ? (
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-[#171716]">{selectedProduct.name}</div>
                      <div className="text-xs text-[#5A5955] tabular-nums">
                        {formatInr(calculateConfiguredPrice(selectedProduct, selectedPlacement.config))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleRotateSelected}
                        title="Rotate 45°"
                        className="p-1.5 bg-[#ECECE7] hover:bg-[#E1E1DB] rounded text-[#171716] cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDuplicateSelected}
                        title="Duplicate"
                        className="p-1.5 bg-[#ECECE7] hover:bg-[#E1E1DB] rounded text-[#171716] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteSelected}
                        title="Remove"
                        className="p-1.5 bg-[#F7ECEA] hover:bg-[#F0DBD7] rounded text-[#9A4B3D] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Finish selectors for selected piece */}
                  {selectedProduct.configurableLayers.includes('wood') && (
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#5A5955]">Timber</span>
                      <div className="flex gap-1.5">
                        {WOOD_FINISHES.map((w) => (
                          <button
                            key={w.id}
                            type="button"
                            title={w.name}
                            onClick={() => updateSelectedConfig({ wood: w.id })}
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              selectedPlacement.config.wood === w.id
                                ? 'border-[var(--accent)] scale-110'
                                : 'border-black/15'
                            }`}
                            style={{ backgroundColor: w.swatch }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedProduct.configurableLayers.includes('fabric') && (
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#5A5955]">Fabric</span>
                      <div className="flex gap-1.5">
                        {FABRIC_FINISHES.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            title={f.name}
                            onClick={() => updateSelectedConfig({ fabric: f.id })}
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              selectedPlacement.config.fabric === f.id
                                ? 'border-[var(--accent)] scale-110'
                                : 'border-black/15'
                            }`}
                            style={{ backgroundColor: f.swatch }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedProduct.configurableLayers.includes('stone') && (
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#5A5955]">Stone</span>
                      <div className="flex gap-1.5">
                        {STONE_FINISHES.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            title={s.name}
                            onClick={() => updateSelectedConfig({ stone: s.id })}
                            className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                              selectedPlacement.config.stone === s.id
                                ? 'border-[var(--accent)] scale-110'
                                : 'border-black/15'
                            }`}
                            style={{ backgroundColor: s.swatch }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#5A5955] leading-relaxed">
                  Click any piece in the 3D room to drag, rotate, duplicate, or swap its finishes.
                </p>
              )}
            </div>

            {/* Placed Item List */}
            <div className="pt-4 border-t border-black/8">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[#171716]">In This Room</span>
                <span className="text-[#5A5955] tabular-nums">{placements.length} items</span>
              </div>
              <div className="max-h-40 overflow-y-auto divide-y divide-black/6">
                {placements.map((p) => {
                  const prod = FURNITURE_CATALOG.find((c) => c.id === p.productId);
                  if (!prod) return null;
                  const active = p.uid === selectedUid;
                  return (
                    <button
                      key={p.uid}
                      type="button"
                      onClick={() => setSelectedUid(p.uid)}
                      className={`w-full py-2 px-1.5 text-left flex items-center justify-between text-xs cursor-pointer transition-colors ${
                        active ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'hover:bg-[#F5F5F2]'
                      }`}
                    >
                      <span className="truncate font-medium">{prod.name}</span>
                      <span className="tabular-nums shrink-0 ml-2">
                        {formatInr(calculateConfiguredPrice(prod, p.config))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <a
              href={buildWhatsAppUrl(brand.whatsappNumber, roomWhatsAppMsg)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 px-4 bg-[#ECECE7] hover:bg-[#E1E1DB] text-[#171716] text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Share Room Quote on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setPlacements(DEFAULT_PLACEMENTS);
                setSelectedUid('p-sofa');
              }}
              className="w-full py-1.5 text-[11px] text-[#5A5955] hover:text-[#171716] cursor-pointer"
            >
              Reset default arrangement
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
