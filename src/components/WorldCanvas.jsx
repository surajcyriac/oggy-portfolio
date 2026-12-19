import React, { useEffect, useRef } from "react";
import * as THREE from "three/webgpu";
import {
  color,
  float,
  uniform,
  normalView,
  positionViewDirection,
  mix,
} from "three/tsl";

/**
 * Persistent Full-Viewport Swiss Monochrome 3D World (Three.js WebGPU + WebGL2 fallback + TSL).
 * Features a winding 3D Catmull-Rom architectural corridor that takes distinct turns at each section:
 *   Hero       -> Straight entry along -Z
 *   Works      -> Sweeping RIGHT turn (+X)
 *   Catalyst   -> Sweeping LEFT turn into deep -Z
 *   Experience -> Sweeping LEFT turn (-X) into orbital gallery
 *   Stack      -> Sweeping RIGHT turn into inner descent
 *   Contact    -> Arrives facing the Fresnel icosahedron sanctuary core
 */
export default function WorldCanvas({ revealed = true }) {
  const hostRef = useRef(null);
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let disposed = false;
    let renderer = null;
    let resizeObserver = null;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050505, 0.02);

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 800;
    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 140);

    const disposables = [];

    // --- 1. Winding 3D Spline Path With Distinct Turns Per Section ---
    const waypoints = [
      new THREE.Vector3(0, 1.4, 18), // 0.00 - Hero entry
      new THREE.Vector3(0, 1.2, -6), // 0.14 - End of Hero
      new THREE.Vector3(12, 1.6, -24), // 0.28 - Works: Sweeping RIGHT turn
      new THREE.Vector3(34, 1.9, -28), // 0.40 - Works exit heading +X
      new THREE.Vector3(44, 1.2, -48), // 0.52 - Catalyst: Sweeping LEFT into -Z
      new THREE.Vector3(28, 0.8, -72), // 0.64 - Catalyst deep corridor
      new THREE.Vector3(0, 1.3, -86), // 0.76 - Experience: Sweeping LEFT (-X)
      new THREE.Vector3(-26, 1.8, -82), // 0.86 - Stack: Sweeping RIGHT turn
      new THREE.Vector3(-24, 1.1, -108), // 0.94 - Final approach
      new THREE.Vector3(-8, 1.1, -126), // 1.00 - Contact sanctuary arrival
    ];

    const curve = new THREE.CatmullRomCurve3(
      waypoints,
      false,
      "catmullrom",
      0.55,
    );
    const FRAME_SAMPLES = 220;
    const frenet = curve.computeFrenetFrames(FRAME_SAMPLES, false);

    // Helper: stable world-up basis along the curve so the corridor floor stays level
    const worldUp = new THREE.Vector3(0, 1, 0);
    const getBasisAt = (t) => {
      const clamped = Math.min(0.999, Math.max(0.001, t));
      const point = curve.getPointAt(clamped);
      const tangent = curve.getTangentAt(clamped).normalize();
      const right = new THREE.Vector3()
        .crossVectors(tangent, worldUp)
        .normalize();
      const up = new THREE.Vector3().crossVectors(right, tangent).normalize();
      return { point, tangent, right, up };
    };

    // --- 2. Continuous Bending Corridor Rails & Wireframe Floor Ribbons ---
    const railOffsets = [
      { rx: -5.4, ry: -3.2, opacity: 0.32 }, // Floor left outer rail
      { rx: -2.2, ry: -3.2, opacity: 0.16 }, // Floor left inner rail
      { rx: 2.2, ry: -3.2, opacity: 0.16 }, // Floor right inner rail
      { rx: 5.4, ry: -3.2, opacity: 0.32 }, // Floor right outer rail
      { rx: -5.4, ry: 3.6, opacity: 0.16 }, // Ceiling left rail
      { rx: 5.4, ry: 3.6, opacity: 0.16 }, // Ceiling right rail
    ];

    railOffsets.forEach(({ rx, ry, opacity }) => {
      const pts = [];
      for (let i = 0; i <= FRAME_SAMPLES; i++) {
        const u = i / FRAME_SAMPLES;
        const { point, right, up } = getBasisAt(u);
        pts.push(
          point.clone().addScaledVector(right, rx).addScaledVector(up, ry),
        );
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      scene.add(line);
      disposables.push(lineGeo, lineMat);
    });

    // Cross-ties along the floor so the turn curvature reads immediately
    const tiePoints = [];
    const TIE_COUNT = 72;
    for (let i = 0; i <= TIE_COUNT; i++) {
      const u = i / TIE_COUNT;
      const { point, right, up } = getBasisAt(u);
      const leftPt = point
        .clone()
        .addScaledVector(right, -5.4)
        .addScaledVector(up, -3.2);
      const rightPt = point
        .clone()
        .addScaledVector(right, 5.4)
        .addScaledVector(up, -3.2);
      tiePoints.push(leftPt, rightPt);
    }
    const tieGeo = new THREE.BufferGeometry().setFromPoints(tiePoints);
    const tieMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    scene.add(new THREE.LineSegments(tieGeo, tieMat));
    disposables.push(tieGeo, tieMat);

    // --- 3. 26 Architectural Monolith Portals Aligned Tangentially Around Every Turn ---
    const PORTAL_COUNT = 26;
    const portalGeo = new THREE.EdgesGeometry(
      new THREE.BoxGeometry(10.8, 6.8, 0.22),
    );
    const portalMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    disposables.push(portalGeo, portalMat);

    const portals = [];
    for (let i = 0; i < PORTAL_COUNT; i++) {
      const u = 0.04 + (i / PORTAL_COUNT) * 0.91;
      const { point, tangent, right, up } = getBasisAt(u);
      const frame = new THREE.LineSegments(portalGeo, portalMat);
      frame.position.copy(point).addScaledVector(up, 0.2);

      // Orient portal perpendicular to the spline tangent so it frames the bend
      const mat4 = new THREE.Matrix4().makeBasis(right, up, tangent);
      frame.quaternion.setFromRotationMatrix(mat4);

      const scale = 0.96 + Math.sin(i * 0.65) * 0.12;
      frame.scale.setScalar(scale);
      scene.add(frame);
      portals.push({
        mesh: frame,
        baseQuat: frame.quaternion.clone(),
        index: i,
      });
    }

    // --- 4. 3D Depth Particles Distributed Along the Entire Winding Corridor ---
    const PARTICLE_COUNT = 300;
    const pGeo = new THREE.OctahedronGeometry(0.048, 0);
    const pMat = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const particles = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);

    const pData = [];
    const dummy = new THREE.Object3D();
    const brightWhite = new THREE.Color(0xffffff);
    const midSilver = new THREE.Color(0x71717a);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const u = Math.random() * 0.99;
      const { point, right, up } = getBasisAt(u);
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.8 + Math.random() * 9.5;
      const pos = point
        .clone()
        .addScaledVector(right, Math.cos(angle) * radius)
        .addScaledVector(up, Math.sin(angle) * radius * 0.62);

      const scale = 0.4 + Math.random() * 1.25;
      const speed = 0.15 + Math.random() * 0.32;
      const phase = Math.random() * Math.PI * 2;
      pData.push({ x: pos.x, y: pos.y, z: pos.z, scale, speed, phase });

      dummy.position.copy(pos);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
      particles.setColorAt(i, i % 4 === 0 ? brightWhite : midSilver);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    scene.add(particles);
    disposables.push(pGeo, pMat);

    // --- 5. Inner Sanctuary Core Placed Ahead of the Final Waypoint ---
    const endBasis = getBasisAt(0.99);
    const coreGroup = new THREE.Group();
    coreGroup.position
      .copy(endBasis.point)
      .addScaledVector(endBasis.tangent, 14);

    const icoGeo = new THREE.IcosahedronGeometry(3.2, 2);
    const icoMat = new THREE.MeshBasicNodeMaterial({
      wireframe: true,
      transparent: true,
      depthWrite: false,
    });
    const nDotV = normalView.dot(positionViewDirection).saturate();
    const fresnel = float(1.0).sub(nDotV).pow(2.2);
    icoMat.colorNode = mix(color(0x52525b), color(0xd4d4d8), fresnel);
    icoMat.opacityNode = mix(float(0.1), float(0.36), fresnel);

    const coreMesh = new THREE.Mesh(icoGeo, icoMat);
    coreGroup.add(coreMesh);

    const ringGeo = new THREE.TorusGeometry(4.8, 0.018, 12, 96);
    const ringMat = new THREE.MeshBasicNodeMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 2.4;
    const ring2 = new THREE.Mesh(ringGeo, ringMat);
    ring2.rotation.y = Math.PI / 3;
    coreGroup.add(ring1, ring2);

    scene.add(coreGroup);
    disposables.push(icoGeo, icoMat, ringGeo, ringMat);

    // --- Scroll, Turn Curvature & Mouse State ---
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };
    let targetProgress = 0;
    let currentProgress = 0;
    let revealBlend = revealedRef.current ? 1 : 0;
    let currentBank = 0;

    const updateScrollTarget = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      targetProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const onPointerMove = (e) => {
      targetMouse.x = (e.clientX / (window.innerWidth || 1)) * 2 - 1;
      targetMouse.y = -((e.clientY / (window.innerHeight || 1)) * 2 - 1);
    };

    const onPointerLeave = () => {
      targetMouse.x = 0;
      targetMouse.y = 0;
    };

    window.addEventListener("scroll", updateScrollTarget, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave, { passive: true });
    updateScrollTarget();

    const startTime = performance.now();

    const initRenderer = async () => {
      try {
        const r = new THREE.WebGPURenderer({
          antialias: true,
          alpha: true,
        });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        r.setSize(window.innerWidth, window.innerHeight);
        r.setClearColor(0x050505, 1);

        await r.init();

        if (disposed) {
          r.dispose();
          return;
        }

        renderer = r;
        r.domElement.style.width = "100%";
        r.domElement.style.height = "100%";
        r.domElement.style.display = "block";
        host.appendChild(r.domElement);

        const handleResize = () => {
          if (!renderer) return;
          const w = window.innerWidth;
          const h = window.innerHeight;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          updateScrollTarget();
        };

        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(host);
        window.addEventListener("resize", handleResize, { passive: true });

        if (prefersReduced) {
          const { point, tangent } = getBasisAt(0.02);
          camera.position.copy(point);
          camera.lookAt(point.clone().addScaledVector(tangent, 16));
          renderer.render(scene, camera);
          return;
        }

        const prevTangent = new THREE.Vector3();
        const nextTangent = new THREE.Vector3();
        const turnCross = new THREE.Vector3();
        const lookTarget = new THREE.Vector3();

        renderer.setAnimationLoop(() => {
          if (disposed) return;

          const elapsed = (performance.now() - startTime) * 0.001;

          const targetReveal = revealedRef.current ? 1 : 0;
          revealBlend += (targetReveal - revealBlend) * 0.032;

          currentMouse.x += (targetMouse.x - currentMouse.x) * 0.045;
          currentMouse.y += (targetMouse.y - currentMouse.y) * 0.045;
          currentProgress += (targetProgress - currentProgress) * 0.05;

          // Position along the winding spline (starts slightly back until intro lifts)
          const u = Math.min(0.95, Math.max(0.002, currentProgress * 0.94));
          const { point, tangent, right, up } = getBasisAt(u);
          const lookAheadU = Math.min(0.995, u + 0.045);
          const ahead = curve.getPointAt(lookAheadU);

          // Compute local horizontal turn direction for cinematic Steadicam banking
          prevTangent
            .copy(curve.getTangentAt(Math.max(0.001, u - 0.015)))
            .normalize();
          nextTangent
            .copy(curve.getTangentAt(Math.min(0.999, u + 0.015)))
            .normalize();
          turnCross.crossVectors(prevTangent, nextTangent);
          const targetBank = THREE.MathUtils.clamp(
            turnCross.y * 1.4,
            -0.11,
            0.11,
          );
          currentBank += (targetBank - currentBank) * 0.06;

          const introBack = (1 - revealBlend) * 7.5;
          camera.position
            .copy(point)
            .addScaledVector(tangent, -introBack)
            .addScaledVector(right, currentMouse.x * 1.05)
            .addScaledVector(up, currentMouse.y * 0.55);

          lookTarget
            .copy(ahead)
            .addScaledVector(right, currentMouse.x * 0.65)
            .addScaledVector(up, currentMouse.y * 0.35);

          camera.up.copy(worldUp);
          camera.lookAt(lookTarget);
          // Apply subtle cinema banking into each left/right section turn
          camera.rotateZ(currentBank - currentMouse.x * 0.025);

          // Animate sanctuary core
          coreMesh.rotation.y = elapsed * 0.16;
          coreMesh.rotation.x = elapsed * 0.09;
          ring1.rotation.z = elapsed * 0.22;
          ring2.rotation.x = elapsed * 0.18;

          // Subtle ambient float on corridor particles
          for (let i = 0; i < PARTICLE_COUNT; i++) {
            const p = pData[i];
            dummy.position.set(
              p.x + Math.sin(elapsed * p.speed + p.phase) * 0.18,
              p.y + Math.cos(elapsed * p.speed + p.phase) * 0.18,
              p.z,
            );
            dummy.rotation.set(elapsed * 0.2 + p.phase, elapsed * 0.15, 0);
            dummy.scale.setScalar(p.scale);
            dummy.updateMatrix();
            particles.setMatrixAt(i, dummy.matrix);
          }
          particles.instanceMatrix.needsUpdate = true;

          renderer.render(scene, camera);
        });
      } catch {
        // Fallback to solid #050505
      }
    };

    initRenderer();

    return () => {
      disposed = true;
      window.removeEventListener("scroll", updateScrollTarget);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      if (resizeObserver) resizeObserver.disconnect();
      if (renderer) {
        renderer.setAnimationLoop(null);
        if (renderer.domElement && renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
        renderer.dispose();
      }
      disposables.forEach((d) => d.dispose());
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
