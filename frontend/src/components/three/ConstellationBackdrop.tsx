"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ViewPerspective } from "@/lib/types";

interface ConstellationBackdropProps {
  isLight: boolean;
  perspective: ViewPerspective;
  isAuthenticated: boolean;
}

const CITY_ANCHORS = [
  { name: "Munich", lat: 48.13, lon: 11.58, color: 0xe07a5f },
  { name: "Berlin", lat: 52.52, lon: 13.4, color: 0x81b29a },
  { name: "Bengaluru", lat: 12.97, lon: 77.59, color: 0xe9c46a },
  { name: "Toronto", lat: 43.65, lon: -79.38, color: 0xe07a5f },
  { name: "Tokyo", lat: 35.67, lon: 139.65, color: 0x81b29a },
];

function latLonToVec3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

export function ConstellationBackdrop({
  isLight,
  perspective,
  isAuthenticated,
}: ConstellationBackdropProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef({ isLight, perspective, isAuthenticated });
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);

  useEffect(() => {
    modeRef.current = { isLight, perspective, isAuthenticated };
  }, [isLight, perspective, isAuthenticated]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.15, 8.8);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Subtle 3D Accent Floor Grids (dark & light theme variants)
    const darkFloorGrid = new THREE.GridHelper(28, 28, 0xe07a5f, 0x33302a);
    darkFloorGrid.position.set(0, -3.1, -2.5);
    darkFloorGrid.rotation.x = 0.08;
    const darkGridMats = Array.isArray(darkFloorGrid.material)
      ? darkFloorGrid.material
      : [darkFloorGrid.material];
    darkGridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.14;
    });
    scene.add(darkFloorGrid);

    const lightFloorGrid = new THREE.GridHelper(28, 28, 0xc45538, 0xb8b09c);
    lightFloorGrid.position.set(0, -3.1, -2.5);
    lightFloorGrid.rotation.x = 0.08;
    const lightGridMats = Array.isArray(lightFloorGrid.material)
      ? lightFloorGrid.material
      : [lightFloorGrid.material];
    lightGridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.24;
    });
    lightFloorGrid.visible = false;
    scene.add(lightFloorGrid);

    // =========================================================================
    // SCENE 1: LANDING — MORPHING SPHERE-TO-CONSTELLATION + INTERACTIVE HUBS
    // =========================================================================
    const landingGroup = new THREE.Group();
    landingGroup.position.set(1.9, 0, 0);
    scene.add(landingGroup);

    const globeGeo = new THREE.IcosahedronGeometry(2.35, 2);
    const globeMat = new THREE.MeshBasicMaterial({
      color: 0xe07a5f,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    landingGroup.add(globeMesh);

    const ringGeo = new THREE.TorusGeometry(2.9, 0.012, 12, 120);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe9c46a,
      transparent: true,
      opacity: 0.24,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2.6;
    ringMesh.rotation.y = 0.35;
    landingGroup.add(ringMesh);

    const ring2Geo = new THREE.TorusGeometry(3.35, 0.008, 12, 120);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0x81b29a,
      transparent: true,
      opacity: 0.18,
    });
    const ring2Mesh = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2Mesh.rotation.x = -Math.PI / 3.2;
    ring2Mesh.rotation.z = 0.5;
    landingGroup.add(ring2Mesh);

    const posAttr = globeGeo.attributes.position;
    const basePts: THREE.Vector3[] = [];
    const dispersedPts: THREE.Vector3[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < posAttr.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(posAttr, i);
      const key = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        basePts.push(v.clone());
        const dir = v.clone().normalize();
        const spread = 2.6 + ((i * 17) % 10) * 0.28;
        const twist = new THREE.Vector3(
          Math.sin(i * 1.7) * 1.4,
          Math.cos(i * 1.3) * 1.1,
          Math.sin(i * 0.9) * 1.2
        );
        dispersedPts.push(dir.multiplyScalar(spread).add(twist));
      }
    }

    const morphPositions = new Float32Array(basePts.length * 3);
    basePts.forEach((v, idx) => {
      morphPositions[idx * 3] = v.x;
      morphPositions[idx * 3 + 1] = v.y;
      morphPositions[idx * 3 + 2] = v.z;
    });
    const nodesGeo = new THREE.BufferGeometry();
    nodesGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(morphPositions, 3)
    );
    const nodesMat = new THREE.PointsMaterial({
      color: 0x5eead4,
      size: 0.095,
      transparent: true,
      opacity: 0.85,
    });
    const globeNodes = new THREE.Points(nodesGeo, nodesMat);
    landingGroup.add(globeNodes);

    const hubGroup = new THREE.Group();
    const hubMeshes: THREE.Mesh[] = [];
    const hubGeo = new THREE.SphereGeometry(0.11, 16, 16);
    CITY_ANCHORS.forEach((city) => {
      const mat = new THREE.MeshBasicMaterial({
        color: city.color,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(hubGeo, mat);
      const p = latLonToVec3(city.lat, city.lon, 2.38);
      mesh.position.copy(p);
      mesh.userData = { cityName: city.name, basePos: p.clone() };
      hubMeshes.push(mesh);
      hubGroup.add(mesh);
    });
    landingGroup.add(hubGroup);

    const arcGroup = new THREE.Group();
    const arcMaterials: THREE.LineBasicMaterial[] = [];
    for (let i = 0; i < CITY_ANCHORS.length; i++) {
      const a = latLonToVec3(CITY_ANCHORS[i].lat, CITY_ANCHORS[i].lon, 2.38);
      const next = CITY_ANCHORS[(i + 1) % CITY_ANCHORS.length];
      const b = latLonToVec3(next.lat, next.lon, 2.38);
      const mid = a
        .clone()
        .add(b)
        .multiplyScalar(0.5)
        .normalize()
        .multiplyScalar(3.35);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(
        curve.getPoints(36)
      );
      const arcMat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? 0x81b29a : 0xe07a5f,
        transparent: true,
        opacity: 0.45,
      });
      arcMaterials.push(arcMat);
      arcGroup.add(new THREE.Line(arcGeo, arcMat));
    }
    landingGroup.add(arcGroup);

    // =========================================================================
    // SCENE 2: WORKSPACE — SANCTUARY CONSTELLATION DRIFT (OPTION 1)
    // =========================================================================
    const workspaceGroup = new THREE.Group();
    workspaceGroup.visible = false;
    scene.add(workspaceGroup);

    const driftCount = 72;
    const driftPos = new Float32Array(driftCount * 3);
    const driftVelocities: THREE.Vector3[] = [];
    for (let i = 0; i < driftCount; i++) {
      driftPos[i * 3] = (Math.random() - 0.5) * 15;
      driftPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      driftPos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1;
      driftVelocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.0045,
          (Math.random() - 0.5) * 0.0035,
          (Math.random() - 0.5) * 0.002
        )
      );
    }
    const driftGeo = new THREE.BufferGeometry();
    driftGeo.setAttribute("position", new THREE.BufferAttribute(driftPos, 3));
    const driftMat = new THREE.PointsMaterial({
      color: 0x14b8a6,
      size: 0.065,
      transparent: true,
      opacity: 0.48,
    });
    const driftPoints = new THREE.Points(driftGeo, driftMat);
    workspaceGroup.add(driftPoints);

    const maxSegments = 180;
    const linePos = new Float32Array(maxSegments * 6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.16,
    });
    const driftLines = new THREE.LineSegments(lineGeo, lineMat);
    workspaceGroup.add(driftLines);

    // =========================================================================
    // SCROLL + POINTER INTERACTIVITY + RAYCASTING
    // =========================================================================
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let scrollRaf = 0;

    const readScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
      scrollTarget = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        readScroll();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    readScroll();

    const pointer = new THREE.Vector2(99, 99);
    const raycaster = new THREE.Raycaster();
    let isDragging = false;
    let lastDragX = 0;
    let lastDragY = 0;
    let spinVelX = 0;
    let spinVelY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let lastHoveredName: string | null = null;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("button, a, input, textarea, select")) return;
      isDragging = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointer.set(nx, ny);
      targetMouseX = nx * 0.25;
      targetMouseY = ny * 0.18;

      if (isDragging && !modeRef.current.isAuthenticated) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        spinVelY = dx * 0.005;
        spinVelX = dy * 0.004;
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let isMobile = false;
    const resizeObserver = new ResizeObserver(() => {
      if (!container || !renderer) return;
      const width = container.clientWidth;
      const height = Math.max(container.clientHeight, 1);
      isMobile = width < 768;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();
      const {
        isLight: lightNow,
        perspective: perspNow,
        isAuthenticated: authedNow,
      } = modeRef.current;

      landingGroup.visible = !authedNow;
      workspaceGroup.visible = authedNow;

      // Adapt 3D floor grid theme, opacity & subtle drift
      darkFloorGrid.visible = !lightNow;
      lightFloorGrid.visible = lightNow;
      darkGridMats.forEach((m) => {
        m.opacity = authedNow ? 0.08 : 0.16;
      });
      lightGridMats.forEach((m) => {
        m.opacity = authedNow ? 0.16 : 0.26;
      });
      if (!prefersReducedMotion) {
        const zPos = -2.5 + ((elapsed * 0.15) % 1);
        darkFloorGrid.position.z = zPos;
        lightFloorGrid.position.z = zPos;
      }

      if (!authedNow) {
        scrollCurrent += (scrollTarget - scrollCurrent) * 0.08;
        const morphFactor = Math.sin(scrollCurrent * Math.PI);

        const attr = nodesGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < basePts.length; i++) {
          const b = basePts[i];
          const d = dispersedPts[i];
          attr.setXYZ(
            i,
            THREE.MathUtils.lerp(b.x, d.x, morphFactor),
            THREE.MathUtils.lerp(b.y, d.y, morphFactor),
            THREE.MathUtils.lerp(b.z, d.z, morphFactor)
          );
        }
        attr.needsUpdate = true;

        globeMat.color.lerp(
          new THREE.Color(lightNow ? 0xc45538 : 0xe07a5f),
          0.08
        );
        globeMat.opacity = (lightNow ? 0.34 : 0.18) * (1 - morphFactor * 0.65);
        ringMat.opacity = (lightNow ? 0.36 : 0.24) * (1 - morphFactor * 0.5);
        ring2Mat.opacity = (lightNow ? 0.3 : 0.18) * (1 - morphFactor * 0.5);
        nodesMat.color.lerp(
          new THREE.Color(lightNow ? 0xc45538 : 0xf4a261),
          0.08
        );
        nodesMat.opacity = lightNow ? 0.95 : 0.85;

        const baseX = isMobile ? 0.15 : 2.1 - morphFactor * 1.75;
        landingGroup.position.x = baseX;
        landingGroup.position.y = Math.sin(scrollCurrent * Math.PI) * 0.25;
        const scale = (isMobile ? 0.78 : 1.0) * (1 + morphFactor * 0.12);
        landingGroup.scale.setScalar(scale);

        if (!prefersReducedMotion) {
          landingGroup.rotation.y += 0.0018 + spinVelY;
          landingGroup.rotation.x += spinVelX;
          landingGroup.rotation.z = scrollCurrent * 0.35;
          spinVelY *= 0.93;
          spinVelX *= 0.93;
          ringMesh.rotation.z += 0.0011;
          ring2Mesh.rotation.y -= 0.0013;
        }

        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(hubMeshes, false);
        const hitName =
          hits.length > 0 ? (hits[0].object.userData.cityName as string) : null;

        if (hitName !== lastHoveredName) {
          lastHoveredName = hitName;
          setHoveredCity(hitName);
        }

        hubMeshes.forEach((mesh) => {
          const isHit = mesh.userData.cityName === hitName;
          const basePos = mesh.userData.basePos as THREE.Vector3;
          mesh.position.copy(basePos).multiplyScalar(1 + morphFactor * 0.22);
          mesh.scale.setScalar(isHit ? 1.75 : 1.0);
        });

        arcMaterials.forEach((m, idx) => {
          m.opacity =
            ((lightNow ? 0.56 : 0.42) + Math.sin(elapsed * 1.4 + idx) * 0.1) *
            (1 - morphFactor * 0.4);
        });
      } else {
        const targetDriftHex =
          perspNow === "organizer"
            ? lightNow
              ? 0x2e6f56
              : 0x81b29a
            : lightNow
            ? 0xc45538
            : 0xe07a5f;
        driftMat.color.lerp(new THREE.Color(targetDriftHex), 0.06);
        driftMat.opacity = lightNow ? 0.72 : 0.48;
        lineMat.color.lerp(
          new THREE.Color(lightNow ? 0x8c5e3c : 0xd4a373),
          0.06
        );
        lineMat.opacity = lightNow ? 0.32 : 0.18;

        const pAttr = driftGeo.attributes.position as THREE.BufferAttribute;
        if (!prefersReducedMotion) {
          for (let i = 0; i < driftCount; i++) {
            const vel = driftVelocities[i];
            let x = pAttr.getX(i) + vel.x;
            let y = pAttr.getY(i) + vel.y;
            let z = pAttr.getZ(i) + vel.z;
            if (x > 7.5 || x < -7.5) vel.x *= -1;
            if (y > 4.5 || y < -4.5) vel.y *= -1;
            if (z > 1 || z < -3) vel.z *= -1;
            x = THREE.MathUtils.clamp(x, -7.5, 7.5);
            y = THREE.MathUtils.clamp(y, -4.5, 4.5);
            z = THREE.MathUtils.clamp(z, -3, 1);
            pAttr.setXYZ(i, x, y, z);
          }
          pAttr.needsUpdate = true;
        }

        const lAttr = lineGeo.attributes.position as THREE.BufferAttribute;
        let segIdx = 0;
        const maxDistSq = 2.6 * 2.6;
        for (let i = 0; i < driftCount && segIdx < maxSegments; i++) {
          const ax = pAttr.getX(i);
          const ay = pAttr.getY(i);
          const az = pAttr.getZ(i);
          for (let j = i + 1; j < driftCount && segIdx < maxSegments; j++) {
            const bx = pAttr.getX(j);
            const by = pAttr.getY(j);
            const bz = pAttr.getZ(j);
            const dx = ax - bx;
            const dy = ay - by;
            const dz = az - bz;
            if (dx * dx + dy * dy + dz * dz < maxDistSq) {
              lAttr.setXYZ(segIdx * 2, ax, ay, az);
              lAttr.setXYZ(segIdx * 2 + 1, bx, by, bz);
              segIdx++;
            }
          }
        }
        lineGeo.setDrawRange(0, segIdx * 2);
        lAttr.needsUpdate = true;
      }

      if (!prefersReducedMotion) {
        camera.position.x += (targetMouseX - camera.position.x) * 0.03;
        camera.position.y += (-targetMouseY + 0.15 - camera.position.y) * 0.03;
        camera.lookAt(0, 0, 0);
      }

      renderer?.render(scene, camera);
      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(animId);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
      resizeObserver.disconnect();
      darkFloorGrid.geometry.dispose();
      darkGridMats.forEach((m) => m.dispose());
      lightFloorGrid.geometry.dispose();
      lightGridMats.forEach((m) => m.dispose());
      globeGeo.dispose();
      globeMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      nodesGeo.dispose();
      nodesMat.dispose();
      hubGeo.dispose();
      driftGeo.dispose();
      driftMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      renderer?.dispose();
    };
  }, []);

  const gridLineStroke = isLight ? "#d6cfc0" : "#1d1b18";
  const accentColor =
    perspective === "organizer" && isAuthenticated
      ? isLight
        ? "#2e6f56"
        : "#81b29a"
      : isLight
      ? "#c45538"
      : "#e07a5f";
  const secondaryAccent = isLight ? "#8c5e3c" : "#d4a373";

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        {/* Subtle Architectural SVG Grid */}
        <svg className="absolute inset-0 h-full w-full opacity-85">
          <defs>
            <pattern
              id="invisible-minor-grid"
              width="64"
              height="64"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 64 0 L 0 0 0 64"
                fill="none"
                stroke={gridLineStroke}
                strokeWidth="1"
              />
            </pattern>
            <pattern
              id="invisible-accent-grid"
              width="256"
              height="256"
              patternUnits="userSpaceOnUse"
            >
              <rect width="256" height="256" fill="url(#invisible-minor-grid)" />
              <path
                d="M -5 0 L 5 0 M 0 -5 L 0 5"
                stroke={accentColor}
                strokeWidth="1.2"
                strokeOpacity={isLight ? 0.55 : 0.28}
              />
              <path
                d="M 124 128 L 132 128 M 128 124 L 128 132"
                stroke={secondaryAccent}
                strokeWidth="1.2"
                strokeOpacity={isLight ? 0.42 : 0.2}
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#invisible-accent-grid)" />
        </svg>

        {/* WebGL 3D Scene Layer */}
        <div ref={mountRef} className="relative h-full w-full" />
      </div>

      {/* Interactive City Hub Indicator when hovering a 3D globe node */}
      {hoveredCity && !isAuthenticated && (
        <div className="surface-card caption-3 pointer-events-none fixed bottom-6 left-6 z-40 flex items-center gap-2 rounded-xl px-3 py-2 text-teal-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>Active hub: {hoveredCity}</span>
        </div>
      )}
    </>
  );
}
