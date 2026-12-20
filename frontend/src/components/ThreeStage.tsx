"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useApp } from "./AppProviders";

export type ThreeSceneKind =
  | "overview"
  | "radar"
  | "pin"
  | "donate"
  | "route"
  | "shelter"
  | "loop"
  | "role";

type AnimalModel = "paw" | "stag";

interface ThreeStageProps {
  kind: ThreeSceneKind;
  badgeText: string;
  bottomLabel: string;
  footerLeft: string;
  activeIndex?: number;
  barHeights?: [number, number, number];
}

function buildHearthPaw(warmMat: THREE.Material): THREE.Group {
  const pawGroup = new THREE.Group();
  pawGroup.position.set(0, -0.1, 0);

  const padShape = new THREE.Shape();
  padShape.moveTo(0, -0.78);
  padShape.bezierCurveTo(0.85, -0.82, 1.05, -0.15, 0.72, 0.35);
  padShape.bezierCurveTo(0.45, 0.74, -0.45, 0.74, -0.72, 0.35);
  padShape.bezierCurveTo(-1.05, -0.15, -0.85, -0.82, 0, -0.78);

  const padGeo = new THREE.ExtrudeGeometry(padShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.12,
    bevelThickness: 0.12,
  });
  padGeo.center();
  const mainPad = new THREE.Mesh(padGeo, warmMat);
  mainPad.position.set(0, -0.25, 0);
  pawGroup.add(mainPad);

  const toes = [
    { x: -1.02, y: 0.52, rx: 0.26, ry: 0.34, rz: 0.32 },
    { x: -0.38, y: 0.98, rx: 0.28, ry: 0.37, rz: 0.1 },
    { x: 0.38, y: 0.98, rx: 0.28, ry: 0.37, rz: -0.1 },
    { x: 1.02, y: 0.52, rx: 0.26, ry: 0.34, rz: -0.32 },
  ];
  toes.forEach((t) => {
    const geo = new THREE.SphereGeometry(1, 28, 20);
    geo.scale(t.rx, t.ry, 0.24);
    const toe = new THREE.Mesh(geo, warmMat);
    toe.position.set(t.x, t.y, 0.04);
    toe.rotation.z = t.rz;
    pawGroup.add(toe);
  });

  return pawGroup;
}

function buildWinterStag(
  warmMat: THREE.Material,
  stoneMat: THREE.Material,
  ringMat: THREE.Material
): THREE.Group {
  const stagGroup = new THREE.Group();
  stagGroup.position.set(0, -0.15, 0);

  const chestGeo = new THREE.SphereGeometry(0.46, 28, 22);
  chestGeo.scale(1.12, 0.72, 0.95);
  const chestMesh = new THREE.Mesh(chestGeo, warmMat);
  chestMesh.position.set(0, -0.78, -0.12);
  stagGroup.add(chestMesh);

  const neckPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.4, 0.06),
    new THREE.Vector2(0.32, 0.32),
    new THREE.Vector2(0.25, 0.58),
    new THREE.Vector2(0.22, 0.78),
    new THREE.Vector2(0.01, 0.8),
  ];
  const neckGeo = new THREE.LatheGeometry(neckPts, 28);
  const neckMesh = new THREE.Mesh(neckGeo, warmMat);
  neckMesh.position.set(0, -0.78, -0.14);
  neckMesh.rotation.x = 0.22;
  stagGroup.add(neckMesh);

  const craniumGeo = new THREE.SphereGeometry(0.32, 28, 22);
  craniumGeo.scale(0.92, 0.96, 1.18);
  const craniumMesh = new THREE.Mesh(craniumGeo, warmMat);
  craniumMesh.position.set(0, 0.05, 0.14);
  stagGroup.add(craniumMesh);

  const browGeo = new THREE.SphereGeometry(0.18, 20, 16);
  browGeo.scale(1.25, 0.55, 0.9);
  const browMesh = new THREE.Mesh(browGeo, warmMat);
  browMesh.position.set(0, 0.18, 0.28);
  stagGroup.add(browMesh);

  const snoutGeo = new THREE.CylinderGeometry(0.13, 0.23, 0.54, 24);
  const snoutMesh = new THREE.Mesh(snoutGeo, warmMat);
  snoutMesh.rotation.x = Math.PI * 0.42;
  snoutMesh.position.set(0, -0.05, 0.46);
  stagGroup.add(snoutMesh);

  const muzzleGeo = new THREE.SphereGeometry(0.135, 20, 16);
  muzzleGeo.scale(1.0, 0.92, 1.08);
  const muzzleMesh = new THREE.Mesh(muzzleGeo, warmMat);
  muzzleMesh.position.set(0, -0.11, 0.72);
  stagGroup.add(muzzleMesh);

  const noseGeo = new THREE.SphereGeometry(0.062, 16, 12);
  noseGeo.scale(1.12, 0.85, 0.88);
  const noseMesh = new THREE.Mesh(noseGeo, ringMat);
  noseMesh.position.set(0, -0.07, 0.83);
  stagGroup.add(noseMesh);

  function addTube(points: THREE.Vector3[], radius: number, mat: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 10, false), mat);
    stagGroup.add(tube);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 10), mat);
    tip.position.copy(points[points.length - 1]);
    stagGroup.add(tip);
  }

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), ringMat);
    eye.position.set(side * 0.21, 0.1, 0.36);
    stagGroup.add(eye);

    const earGeo = new THREE.SphereGeometry(0.16, 20, 16);
    earGeo.scale(0.38, 1.18, 0.68);
    const ear = new THREE.Mesh(earGeo, warmMat);
    ear.position.set(side * 0.31, 0.25, 0.02);
    ear.rotation.z = -side * 0.95;
    ear.rotation.y = side * 0.32;
    ear.rotation.x = -0.22;
    stagGroup.add(ear);

    addTube(
      [
        new THREE.Vector3(side * 0.14, 0.3, 0.04),
        new THREE.Vector3(side * 0.36, 0.56, -0.06),
        new THREE.Vector3(side * 0.68, 0.9, -0.14),
        new THREE.Vector3(side * 0.82, 1.22, 0.02),
        new THREE.Vector3(side * 0.64, 1.42, 0.16),
      ],
      0.042,
      stoneMat
    );

    addTube(
      [
        new THREE.Vector3(side * 0.28, 0.46, -0.02),
        new THREE.Vector3(side * 0.34, 0.55, 0.24),
        new THREE.Vector3(side * 0.26, 0.7, 0.42),
      ],
      0.025,
      stoneMat
    );

    addTube(
      [
        new THREE.Vector3(side * 0.56, 0.76, -0.1),
        new THREE.Vector3(side * 0.68, 0.96, 0.14),
        new THREE.Vector3(side * 0.6, 1.16, 0.26),
      ],
      0.025,
      stoneMat
    );

    addTube(
      [
        new THREE.Vector3(side * 0.78, 1.06, -0.06),
        new THREE.Vector3(side * 0.96, 1.26, -0.12),
        new THREE.Vector3(side * 0.96, 1.44, -0.02),
      ],
      0.022,
      stoneMat
    );
  });

  return stagGroup;
}

export function ThreeStage({
  kind,
  badgeText,
  bottomLabel,
  footerLeft,
  activeIndex = 0,
  barHeights = [1.4, 1.0, 0.45],
}: ThreeStageProps) {
  const { isDark } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isSpinning, setIsSpinning] = useState(true);
  const [activeModel, setActiveModel] = useState<AnimalModel>("paw");
  const [pulseMode, setPulseMode] = useState(true);
  const [orbitReadout, setOrbitReadout] = useState("θ 024° · φ 014°");

  const spinningRef = useRef(true);
  const pulseRef = useRef(true);
  const modelRef = useRef<AnimalModel>("paw");
  const rotRef = useRef({ targetY: 0.42, targetX: 0.24, currentY: 0.42, currentX: 0.24 });
  const zoomRef = useRef({ target: 5.4, current: 5.4 });
  const ringMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const stoneMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pawGroupRef = useRef<THREE.Group | null>(null);
  const stagGroupRef = useRef<THREE.Group | null>(null);
  const barsRef = useRef<THREE.Mesh[]>([]);

  const showAnimalSwitcher = kind === "overview";

  useEffect(() => {
    spinningRef.current = isSpinning;
  }, [isSpinning]);

  useEffect(() => {
    pulseRef.current = pulseMode;
  }, [pulseMode]);

  useEffect(() => {
    modelRef.current = activeModel;
    if (pawGroupRef.current && stagGroupRef.current) {
      pawGroupRef.current.visible = activeModel === "paw";
      stagGroupRef.current.visible = activeModel === "stag";
    }
  }, [activeModel]);

  useEffect(() => {
    if (stoneMatRef.current) {
      stoneMatRef.current.color.setHex(isDark ? 0xefeae2 : 0xd6cec4);
    }
    if (ringMatRef.current) {
      ringMatRef.current.color.setHex(isDark ? 0x7e746b : 0x8c8178);
    }
  }, [isDark]);

  useEffect(() => {
    if (kind === "donate" && barsRef.current.length === 3) {
      barHeights.forEach((h, idx) => {
        const mesh = barsRef.current[idx];
        if (mesh) {
          mesh.scale.y = Math.max(0.25, h);
          mesh.position.y = mesh.scale.y / 2 - 0.6;
        }
      });
    }
  }, [kind, barHeights]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const w = container.clientWidth || 520;
    const h = container.clientHeight || 380;
    zoomRef.current = { target: 5.4, current: 5.4 };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0, 0, 5.4);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Exact Lighting Settings
    scene.add(new THREE.AmbientLight(0xfaf7f3, 0.78));
    const key = new THREE.DirectionalLight(0xffe6d5, 1.15);
    key.position.set(4, 5, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc45127, 0.65);
    rim.position.set(-4, -2, 3);
    scene.add(rim);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Exact Standard PBR Materials
    const warmMat = new THREE.MeshStandardMaterial({
      color: 0xc45127,
      roughness: 0.36,
      metalness: 0.18,
      emissive: 0x390c00,
      emissiveIntensity: 0.25,
    });
    const stoneMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0xefeae2 : 0xd6cec4,
      roughness: 0.44,
      metalness: 0.08,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x7e746b : 0x8c8178,
      roughness: 0.45,
      metalness: 0.45,
    });
    const darkCrateMat = new THREE.MeshStandardMaterial({
      color: 0x3b332e,
      roughness: 0.55,
      metalness: 0.12,
    });

    stoneMatRef.current = stoneMat;
    ringMatRef.current = ringMat;
    barsRef.current = [];
    pawGroupRef.current = null;
    stagGroupRef.current = null;

    const isHorizontalRing =
      kind === "pin" ||
      kind === "donate" ||
      kind === "route" ||
      kind === "shelter" ||
      kind === "loop" ||
      kind === "radar";

    if (kind === "overview") {
      const pawGroup = buildHearthPaw(warmMat);
      pawGroup.visible = modelRef.current === "paw";
      rootGroup.add(pawGroup);
      pawGroupRef.current = pawGroup;

      const stagGroup = buildWinterStag(warmMat, stoneMat, ringMat);
      stagGroup.visible = modelRef.current === "stag";
      rootGroup.add(stagGroup);
      stagGroupRef.current = stagGroup;
    } else if (kind === "role") {
      // Sculpted Supply Crate / Hearth Ledger with crossed Ember bands
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.92), darkCrateMat);
      rootGroup.add(crate);
      const band1 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.96), warmMat);
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.96), warmMat);
      const band3 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 0.18), warmMat);
      rootGroup.add(band1, band2, band3);
    } else if (kind === "pin") {
      // Wireframe geohash5 privacy hemisphere dome + teardrop pin
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.42, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: 0xc45127,
          wireframe: true,
          transparent: true,
          opacity: 0.45,
        })
      );
      dome.position.y = -0.35;
      rootGroup.add(dome);

      const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), warmMat);
      pinHead.position.y = 0.42;
      const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 24), warmMat);
      pinTip.rotation.x = Math.PI;
      pinTip.position.y = 0.04;
      rootGroup.add(pinHead, pinTip);
    } else if (kind === "donate") {
      // 3 Cylinder bars inside horizontal ring
      const barColors = [0xc45127, 0x9e6312, 0x2e6b4e];
      [-0.82, 0, 0.82].forEach((x, idx) => {
        const bar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 1.0, 24),
          new THREE.MeshStandardMaterial({
            color: barColors[idx],
            roughness: 0.36,
            metalness: 0.18,
          })
        );
        const hVal = Math.max(0.25, barHeights[idx] || 0.8);
        bar.scale.y = hVal;
        bar.position.set(x, hVal / 2 - 0.6, 0);
        rootGroup.add(bar);
        barsRef.current.push(bar);
      });
    } else if (kind === "route") {
      // Compass needle inside horizontal ring
      const northCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 20), warmMat);
      northCone.rotation.x = Math.PI / 2;
      northCone.position.z = 0.58;
      const southCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 20), stoneMat);
      southCone.rotation.x = -Math.PI / 2;
      southCone.position.z = -0.58;
      rootGroup.add(northCone, southCone);
    } else if (kind === "shelter") {
      // 4 Inventory Deficit Cubes inside horizontal ring
      const specs = [
        { x: -0.9, z: -0.5, color: 0xba1a1a },
        { x: 0.9, z: -0.5, color: 0x9e6312 },
        { x: -0.9, z: 0.6, color: 0xc45127 },
        { x: 0.9, z: 0.6, color: 0x2e6b4e },
      ];
      specs.forEach((s) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.55, 0.55),
          new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.36, metalness: 0.18 })
        );
        m.position.set(s.x, 0, s.z);
        rootGroup.add(m);
      });
    } else if (kind === "loop") {
      // Central icosahedron + 4 orbital stage nodes
      const centerCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), warmMat);
      rootGroup.add(centerCore);

      const nodePositions = [
        [1.65, 0, 0],
        [0, 0, 1.65],
        [-1.65, 0, 0],
        [0, 0, -1.65],
      ];
      nodePositions.forEach(([x, y, z], idx) => {
        const active = idx === activeIndex;
        const mat = active ? warmMat : darkCrateMat;
        const geo =
          idx === 2
            ? new THREE.TorusKnotGeometry(0.16, 0.05, 32, 8)
            : idx % 2 === 1
              ? new THREE.OctahedronGeometry(0.24, 0)
              : new THREE.SphereGeometry(active ? 0.28 : 0.2, 20, 20);
        const node = new THREE.Mesh(geo, mat);
        node.position.set(x, y, z);
        rootGroup.add(node);
      });
    } else if (kind === "radar") {
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 12, 64), warmMat);
      innerRing.rotation.x = Math.PI / 2;
      rootGroup.add(innerRing);
      const beacons = [
        [0.4, 0.35, 0.5, 0xba1a1a],
        [-0.7, 0.2, -0.4, 0xc45127],
        [0.8, 0.25, -0.6, 0x2e6b4e],
      ] as const;
      beacons.forEach(([x, y, z, col]) => {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 16, 16),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.36, metalness: 0.18 })
        );
        m.position.set(x, y, z);
        rootGroup.add(m);
      });
    }

    // Stage Accents: Thin rotating torus ring + 48 floating ember particles
    const ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.68, 0.035, 16, 84),
      ringMat
    );
    ringMesh.rotation.x = isHorizontalRing ? Math.PI / 2 : Math.PI * 0.08;
    if (kind === "pin") ringMesh.position.y = -0.35;
    if (kind === "donate" || kind === "shelter") ringMesh.position.y = -0.55;
    rootGroup.add(ringMesh);

    const pCount = 48;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let j = 0; j < pCount; j++) {
      pPos[j * 3] = (Math.random() - 0.5) * 4.4;
      pPos[j * 3 + 1] = (Math.random() - 0.5) * 3.8;
      pPos[j * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const particlesMesh = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0xc45127,
        size: 0.045,
        transparent: true,
        opacity: 0.65,
      })
    );
    scene.add(particlesMesh);

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      rotRef.current.targetY += (e.clientX - prevX) * 0.01;
      rotRef.current.targetX = Math.max(
        -0.9,
        Math.min(0.9, rotRef.current.targetX + (e.clientY - prevY) * 0.01)
      );
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomRef.current.target = Math.max(3.6, Math.min(7.5, zoomRef.current.target + e.deltaY * 0.003));
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointermove", onPointerMove);
    container.addEventListener("wheel", onWheel, { passive: false });

    const resizeStage = () => {
      if (!container) return;
      const nw = container.clientWidth || 520;
      const nh = container.clientHeight || 380;
      if (nw > 0 && nh > 0) {
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    };
    window.addEventListener("resize", resizeStage);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resizeStage) : null;
    ro?.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (spinningRef.current && !isDragging) {
        rotRef.current.targetY += 0.0035;
      }
      rotRef.current.currentY += (rotRef.current.targetY - rotRef.current.currentY) * 0.1;
      rotRef.current.currentX += (rotRef.current.targetX - rotRef.current.currentX) * 0.1;
      zoomRef.current.current += (zoomRef.current.target - zoomRef.current.current) * 0.1;

      rootGroup.rotation.y = rotRef.current.currentY;
      rootGroup.rotation.x = rotRef.current.currentX;
      camera.position.z = zoomRef.current.current;

      if (pulseRef.current && kind === "overview") {
        const s = 1 + Math.sin(t * 2.2) * 0.025;
        rootGroup.scale.set(s, s, s);
      } else {
        rootGroup.scale.set(1, 1, 1);
      }

      if (!isHorizontalRing) {
        ringMesh.rotation.z = t * 0.18;
      }
      particlesMesh.rotation.y = -t * 0.06;

      renderer.render(scene, camera);

      const degY = String(
        Math.round(((rotRef.current.currentY * 180) / Math.PI) % 360 + 360) % 360
      ).padStart(3, "0");
      const degX = String(Math.round((rotRef.current.currentX * 180) / Math.PI)).padStart(3, "0");
      setOrbitReadout(`θ ${degY}° · φ ${degX}°`);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", resizeStage);
      renderer.dispose();
    };
  }, [kind, activeIndex]);

  const handleReset = () => {
    rotRef.current.targetY = 0.42;
    rotRef.current.targetX = 0.24;
    zoomRef.current.target = 5.4;
  };

  return (
    <div className="p-5 rounded-3xl bg-light-surface-container-low dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant shadow-[0_2px_6px_0_rgba(30,26,23,0.05)] flex flex-col justify-between gap-4 h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        {showAnimalSwitcher ? (
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              aria-pressed={activeModel === "paw"}
              onClick={() => setActiveModel("paw")}
              className={
                activeModel === "paw"
                  ? "px-3 py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-label-sm cursor-pointer"
                  : "px-3 py-1 rounded-full bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-label-sm cursor-pointer"
              }
            >
              Hearth Paw
            </button>
            <button
              type="button"
              aria-pressed={activeModel === "stag"}
              onClick={() => setActiveModel("stag")}
              className={
                activeModel === "stag"
                  ? "px-3 py-1 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-mono text-label-sm cursor-pointer"
                  : "px-3 py-1 rounded-full bg-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-label-sm cursor-pointer"
              }
            >
              Winter Stag
            </button>
          </div>
        ) : (
          <span className="px-3 py-1 rounded-full bg-light-primary/10 dark:bg-dark-primary/15 border border-light-primary/25 font-mono text-label-sm text-light-primary dark:text-dark-primary">
            {badgeText}
          </span>
        )}
        <span className="px-3 py-1 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          {orbitReadout}
        </span>
      </div>

      <div className="relative w-full flex-1 min-h-[380px] rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
        <div
          ref={containerRef}
          className="absolute inset-0 cursor-grab active:cursor-grabbing"
          role="img"
          aria-label={badgeText}
        />
        <div className="pointer-events-none absolute top-3 left-3 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            DRAG TO ORBIT · SCROLL ZOOM
          </span>
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-success" />
          <span className="font-mono text-label-sm text-light-on-surface dark:text-dark-on-surface">
            {showAnimalSwitcher ? (pulseMode ? "RELIEF PULSE" : "STATIC RELIEF") : bottomLabel}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {footerLeft}
        </span>
        <div className="flex items-center gap-1.5">
          {showAnimalSwitcher && (
            <button
              type="button"
              onClick={() => setPulseMode((p) => !p)}
              className="px-3 py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
            >
              {pulseMode ? "Pulse: ON" : "Pulse: OFF"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSpinning((s) => !s)}
            className="px-3 py-1.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
          >
            {isSpinning ? "Pause" : "Rotate"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-full bg-transparent font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
