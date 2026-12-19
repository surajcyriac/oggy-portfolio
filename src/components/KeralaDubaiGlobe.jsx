import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three/webgpu';
import {
  color,
  float,
  uniform,
  time,
  uv,
  normalView,
  positionViewDirection,
  mix,
  smoothstep,
  fract,
  abs,
} from 'three/tsl';

const KERALA = { lat: 9.5916, lon: 76.5222 };
const DUBAI = { lat: 25.2048, lon: 55.2708 };
const RADIUS = 1.15;

function latLonToVec3(lat, lon, r = RADIUS) {
  const latRad = THREE.MathUtils.degToRad(lat);
  const lonRad = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(
    r * Math.cos(latRad) * Math.sin(lonRad),
    r * Math.sin(latRad),
    r * Math.cos(latRad) * Math.cos(lonRad)
  );
}

function formatZoneTime(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).format(new Date());
  } catch {
    return '--:--';
  }
}

/**
 * Swiss Monochrome 3D Dotted Globe highlighting the Kerala, India <-> Dubai, UAE corridor.
 * Built with Three.js WebGPU (automatic WebGL2 fallback) + TSL.
 */
export default function KeralaDubaiGlobe() {
  const hostRef = useRef(null);
  const [clocks, setClocks] = useState(() => ({
    ist: formatZoneTime('Asia/Kolkata'),
    gst: formatZoneTime('Asia/Dubai'),
  }));

  useEffect(() => {
    const id = setInterval(() => {
      setClocks({
        ist: formatZoneTime('Asia/Kolkata'),
        gst: formatZoneTime('Asia/Dubai'),
      });
    }, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let isVisible = true;
    let renderer = null;
    let resizeObserver = null;
    let intersectionObserver = null;

    const scene = new THREE.Scene();

    const width = host.clientWidth || 340;
    const height = host.clientHeight || 320;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
    camera.position.set(0, 0.15, 3.75);

    const globeGroup = new THREE.Group();
    const baseRotY = -THREE.MathUtils.degToRad(65.9);
    const baseRotX = THREE.MathUtils.degToRad(17.4);
    globeGroup.rotation.set(baseRotX, baseRotY, 0);
    scene.add(globeGroup);

    const disposables = [];

    // --- 1. Obsidian Core Sphere with Stark Silver Fresnel Rim ---
    const coreGeo = new THREE.SphereGeometry(RADIUS * 0.992, 48, 48);
    const coreMat = new THREE.MeshBasicNodeMaterial();

    const nDotV = normalView.dot(positionViewDirection).saturate();
    const fresnel = float(1.0).sub(nDotV).pow(3.4);
    coreMat.colorNode = mix(color(0x070707), color(0x525252), fresnel.mul(0.85));
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    globeGroup.add(coreMesh);
    disposables.push(coreGeo, coreMat);

    // Subtle monochrome atmospheric halo
    const atmoGeo = new THREE.SphereGeometry(RADIUS * 1.08, 48, 48);
    const atmoMat = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
    });
    const atmoRim = float(1.0).sub(normalView.dot(positionViewDirection).abs().saturate()).pow(2.6);
    atmoMat.colorNode = color(0xd4d4d8);
    atmoMat.opacityNode = atmoRim.mul(0.24);
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    globeGroup.add(atmoMesh);
    disposables.push(atmoGeo, atmoMat);

    // Architectural hairline graticule
    const wireGeo = new THREE.SphereGeometry(RADIUS * 1.003, 24, 14);
    const wireMat = new THREE.MeshBasicNodeMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    globeGroup.add(wireMesh);
    disposables.push(wireGeo, wireMat);

    // --- 2. Fibonacci Dotted Globe Shell ---
    const DOT_COUNT = 880;
    const dotGeo = new THREE.CircleGeometry(0.0105, 6);
    const dotMat = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const dots = new THREE.InstancedMesh(dotGeo, dotMat, DOT_COUNT);

    const dummy = new THREE.Object3D();
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    const baseDotColor = new THREE.Color(0x3f3f46);
    const corridorDotColor = new THREE.Color(0xd4d4d8);
    const midCorridor = latLonToVec3(17.4, 65.9, RADIUS);

    for (let i = 0; i < DOT_COUNT; i++) {
      const y = 1 - (i / (DOT_COUNT - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = (2 * Math.PI * i) / goldenRatio;

      const x = Math.cos(theta) * rAtY * (RADIUS * 1.008);
      const yPos = y * (RADIUS * 1.008);
      const z = Math.sin(theta) * rAtY * (RADIUS * 1.008);

      dummy.position.set(x, yPos, z);
      dummy.lookAt(x * 2, yPos * 2, z * 2);
      dummy.updateMatrix();
      dots.setMatrixAt(i, dummy.matrix);

      const dist = dummy.position.distanceTo(midCorridor);
      dots.setColorAt(i, dist < 0.72 ? corridorDotColor : baseDotColor);
    }
    dots.instanceMatrix.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    globeGroup.add(dots);
    disposables.push(dotGeo, dotMat);

    // --- 3. Stark White Kerala & Dubai Markers + Pulsing Rings ---
    const keralaPos = latLonToVec3(KERALA.lat, KERALA.lon, RADIUS * 1.015);
    const dubaiPos = latLonToVec3(DUBAI.lat, DUBAI.lon, RADIUS * 1.015);

    const pinGeo = new THREE.SphereGeometry(0.032, 16, 16);
    const pinMat = new THREE.MeshBasicNodeMaterial({ color: 0xffffff });
    disposables.push(pinGeo, pinMat);

    const ringGeo = new THREE.RingGeometry(0.042, 0.055, 28);
    const ringMat = new THREE.MeshBasicNodeMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(ringGeo, ringMat);

    const createMarker = (pos) => {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.copy(pos);
      globeGroup.add(pin);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(pos.clone().multiplyScalar(1.005));
      ring.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(ring);
      return ring;
    };

    const keralaRing = createMarker(keralaPos);
    const dubaiRing = createMarker(dubaiPos);

    // --- 4. Animated Monochrome Light-Pulse Arc ---
    const midPoint = keralaPos.clone().add(dubaiPos).multiplyScalar(0.5);
    midPoint.normalize().multiplyScalar(RADIUS * 1.38);

    const arcCurve = new THREE.QuadraticBezierCurve3(keralaPos, midPoint, dubaiPos);
    const arcGeo = new THREE.TubeGeometry(arcCurve, 64, 0.01, 8, false);
    const uSpeed = uniform(prefersReduced ? 0.0 : 1.0);
    const arcMat = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
    });

    const pulsePos = fract(time.mul(0.36).mul(uSpeed));
    const distPulse = abs(uv().x.sub(pulsePos));
    const pulseGlow = smoothstep(float(0.18), float(0.0), distPulse);

    arcMat.colorNode = mix(color(0x71717a), color(0xffffff), pulseGlow);
    arcMat.opacityNode = mix(float(0.38), float(1.0), pulseGlow);

    const arcMesh = new THREE.Mesh(arcGeo, arcMat);
    globeGroup.add(arcMesh);
    disposables.push(arcGeo, arcMat);

    // --- Interactive Drag-to-Rotate ---
    let isDragging = false;
    let prevPointer = { x: 0, y: 0 };
    let targetOffset = { x: 0, y: 0 };
    let currentOffset = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      isDragging = true;
      prevPointer = { x: e.clientX, y: e.clientY };
      host.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevPointer.x;
      const dy = e.clientY - prevPointer.y;
      prevPointer = { x: e.clientX, y: e.clientY };
      targetOffset.y += dx * 0.008;
      targetOffset.x = THREE.MathUtils.clamp(targetOffset.x + dy * 0.006, -0.7, 0.7);
    };

    const onPointerUp = (e) => {
      isDragging = false;
      host.releasePointerCapture?.(e.pointerId);
    };

    host.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    const startTime = performance.now();

    const initRenderer = async () => {
      try {
        const r = new THREE.WebGPURenderer({
          antialias: true,
          alpha: true,
        });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        r.setSize(host.clientWidth || 340, host.clientHeight || 320);
        r.setClearColor(0x000000, 0);

        await r.init();

        if (disposed) {
          r.dispose();
          return;
        }

        renderer = r;
        r.domElement.style.width = '100%';
        r.domElement.style.height = '100%';
        r.domElement.style.display = 'block';
        host.appendChild(r.domElement);

        const handleResize = () => {
          if (!host || !renderer) return;
          const w = host.clientWidth;
          const h = host.clientHeight;
          if (!w || !h) return;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };

        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(host);

        intersectionObserver = new IntersectionObserver(
          (entries) => {
            isVisible = entries[0]?.isIntersecting ?? true;
          },
          { threshold: 0.01 }
        );
        intersectionObserver.observe(host);

        if (prefersReduced) {
          renderer.render(scene, camera);
          return;
        }

        renderer.setAnimationLoop(() => {
          if (!isVisible || disposed) return;

          const elapsed = (performance.now() - startTime) * 0.001;

          if (!isDragging) {
            targetOffset.x *= 0.985;
            targetOffset.y *= 0.985;
          }

          currentOffset.x += (targetOffset.x - currentOffset.x) * 0.08;
          currentOffset.y += (targetOffset.y - currentOffset.y) * 0.08;

          const swayY = Math.sin(elapsed * 0.42) * 0.14;
          const swayX = Math.cos(elapsed * 0.32) * 0.05;

          globeGroup.rotation.y = baseRotY + currentOffset.y + swayY;
          globeGroup.rotation.x = baseRotX + currentOffset.x + swayX;

          const pulseA = 1 + ((elapsed * 0.72) % 1) * 1.15;
          const pulseB = 1 + (((elapsed * 0.72) + 0.5) % 1) * 1.15;
          keralaRing.scale.setScalar(pulseA);
          dubaiRing.scale.setScalar(pulseB);

          renderer.render(scene, camera);
        });
      } catch {
        // Degrade cleanly
      }
    };

    initRenderer();

    return () => {
      disposed = true;
      host.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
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
    <div className="border border-[var(--border-subtle)] bg-[var(--surface-1)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
        <span className="inline-flex items-center gap-2 text-[var(--ink-primary)]">
          <span className="h-1.5 w-1.5 bg-[var(--ink-primary)]" aria-hidden="true" />
          Corridor Live
        </span>
        <span>Drag to rotate</span>
      </div>
      <div
        ref={hostRef}
        role="img"
        aria-label="Interactive 3D globe showing the connection between Kottayam, Kerala and Dubai, UAE"
        className="h-72 w-full cursor-grab active:cursor-grabbing sm:h-80"
        title="Drag to rotate globe"
      />
      <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] font-mono text-xs tabular">
        <div className="p-3.5">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Kottayam · IST
          </div>
          <div className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
            {clocks.ist} <span className="text-[11px] text-[var(--ink-muted)]">9.59°N</span>
          </div>
        </div>
        <div className="p-3.5">
          <div className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Dubai · GST
          </div>
          <div className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
            {clocks.gst} <span className="text-[11px] text-[var(--ink-muted)]">25.20°N</span>
          </div>
        </div>
      </div>
    </div>
  );
}
