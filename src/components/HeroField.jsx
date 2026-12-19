import React, { useEffect, useRef } from 'react';
import * as THREE from 'three/webgpu';
import {
  color,
  float,
  vec2,
  vec3,
  uniform,
  time,
  positionLocal,
  uv,
  sin,
  cos,
  mix,
  smoothstep,
  length,
} from 'three/tsl';

/**
 * Swiss Monochrome 3D Hero background (Three.js WebGPU + automatic WebGL2 fallback + TSL).
 * Renders a stark silver-white architectural wireframe wave terrain and geometric motes
 * with mouse parallax and scroll-driven Z-axis depth dolly.
 */
export default function HeroField() {
  const hostRef = useRef(null);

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

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 3.0, 8.8);
    camera.lookAt(0, -0.35, 0);

    const uMouse = uniform(new THREE.Vector2(0, 0));
    const uSpeed = uniform(prefersReduced ? 0.0 : 1.0);

    // --- 1. Monochrome Architectural Wireframe Topography ---
    const planeGeo = new THREE.PlaneGeometry(26, 16, 80, 48);
    planeGeo.rotateX(-Math.PI / 2.2);

    const waveMat = new THREE.MeshBasicNodeMaterial({
      wireframe: true,
      transparent: true,
      depthWrite: false,
    });

    const t = time.mul(0.38).mul(uSpeed);
    const pos = positionLocal;

    const wave1 = sin(pos.x.mul(0.38).add(t)).mul(0.38);
    const wave2 = cos(pos.z.mul(0.48).sub(t.mul(0.75))).mul(0.3);
    const wave3 = sin(pos.x.mul(0.18).add(pos.z.mul(0.28)).add(t.mul(0.5))).mul(0.22);

    const mouseWorld = vec2(uMouse.x.mul(7.5), uMouse.y.mul(-4.5));
    const distToMouse = length(pos.xz.sub(mouseWorld));
    const ripple = smoothstep(float(4.8), float(0.0), distToMouse).mul(0.6);

    const elevation = wave1.add(wave2).add(wave3).add(ripple);
    waveMat.positionNode = vec3(pos.x, pos.y.add(elevation), pos.z);

    // Pure Swiss monochrome gradient: dark graphite troughs -> stark white crests
    const crestFactor = smoothstep(float(-0.45), float(0.95), elevation);
    const graphite = color(0x262626);
    const silver = color(0x8a8a8a);
    const starkWhite = color(0xffffff);

    const midTone = mix(graphite, silver, smoothstep(float(-0.5), float(0.25), elevation));
    waveMat.colorNode = mix(midTone, starkWhite, crestFactor.mul(0.9));

    const centeredUv = uv().sub(vec2(0.5, 0.5));
    const edgeFade = smoothstep(float(0.52), float(0.12), length(centeredUv));
    waveMat.opacityNode = edgeFade.mul(mix(float(0.14), float(0.44), crestFactor));

    const waveMesh = new THREE.Mesh(planeGeo, waveMat);
    waveMesh.position.set(0, -1.65, -1.0);
    scene.add(waveMesh);

    // --- 2. Minimal Monochrome Geometric Motes ---
    const MOTE_COUNT = 64;
    const moteGeo = new THREE.OctahedronGeometry(0.032, 0);
    const moteMat = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);

    const moteData = [];
    const dummy = new THREE.Object3D();
    const whiteCol = new THREE.Color(0xffffff);
    const dimCol = new THREE.Color(0x666666);

    for (let i = 0; i < MOTE_COUNT; i++) {
      const x = (Math.random() - 0.5) * 19;
      const y = (Math.random() - 0.5) * 8;
      const z = (Math.random() - 0.5) * 9 - 1.5;
      const scale = 0.45 + Math.random() * 1.1;
      const speed = 0.12 + Math.random() * 0.28;
      const phase = Math.random() * Math.PI * 2;
      moteData.push({ x, y, z, scale, speed, phase });

      dummy.position.set(x, y, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
      motes.setColorAt(i, i % 3 === 0 ? whiteCol : dimCol);
    }
    motes.instanceMatrix.needsUpdate = true;
    if (motes.instanceColor) motes.instanceColor.needsUpdate = true;
    scene.add(motes);

    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };
    let targetScroll = 0;
    let currentScroll = 0;

    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };

    const onPointerLeave = () => {
      targetMouse.x = 0;
      targetMouse.y = 0;
    };

    const onScroll = () => {
      const vh = window.innerHeight || 1;
      targetScroll = Math.min(Math.max(window.scrollY / vh, 0), 1.5);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const startTime = performance.now();

    const initRenderer = async () => {
      try {
        const r = new THREE.WebGPURenderer({
          antialias: true,
          alpha: true,
        });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        r.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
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

          currentMouse.x += (targetMouse.x - currentMouse.x) * 0.04;
          currentMouse.y += (targetMouse.y - currentMouse.y) * 0.04;
          currentScroll += (targetScroll - currentScroll) * 0.06;
          uMouse.value.set(currentMouse.x, currentMouse.y);

          // Depth scroll: dolly camera forward into the wireframe plane as user scrolls
          camera.position.x = currentMouse.x * 0.65;
          camera.position.y = 3.0 + currentMouse.y * 0.25 - currentScroll * 1.15;
          camera.position.z = 8.8 - currentScroll * 3.2;
          camera.lookAt(0, -0.35 - currentScroll * 0.4, 0);

          for (let i = 0; i < MOTE_COUNT; i++) {
            const m = moteData[i];
            const yOffset = ((elapsed * m.speed + m.phase) % 8.0) - 4.0;
            dummy.position.set(
              m.x + Math.sin(elapsed * 0.35 + m.phase) * 0.2,
              yOffset,
              m.z
            );
            dummy.rotation.set(elapsed * 0.25 + m.phase, elapsed * 0.18, 0);
            dummy.scale.setScalar(m.scale);
            dummy.updateMatrix();
            motes.setMatrixAt(i, dummy.matrix);
          }
          motes.instanceMatrix.needsUpdate = true;

          renderer.render(scene, camera);
        });
      } catch {
        // Degrade silently if WebGPU/WebGL is unavailable
      }
    };

    initRenderer();

    return () => {
      disposed = true;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      if (renderer) {
        renderer.setAnimationLoop(null);
        if (renderer.domElement && renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
        renderer.dispose();
      }
      planeGeo.dispose();
      waveMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-95"
    />
  );
}
