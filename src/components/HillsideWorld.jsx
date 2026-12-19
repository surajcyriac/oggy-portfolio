import React, { useEffect, useRef } from 'react';
import * as THREE from 'three/webgpu';
import {
  color,
  float,
  vec3,
  time,
  positionLocal,
  positionWorld,
  sin,
  cos,
  mix,
  smoothstep,
} from 'three/tsl';

// Shared deterministic terrain height function so rock, grass, flowers, boy & camera sit flush
export function getHillHeight(x, z) {
  // Gentle hilltop crest around (0, 0) sloping softly into a scenic valley toward -Z
  const ridge = Math.cos(z * 0.022) * 3.2 + Math.sin(x * 0.045) * 2.1;
  const rolls = Math.sin(x * 0.09 + z * 0.07) * 0.85 + Math.cos(x * 0.06 - z * 0.11) * 0.65;
  // Softly flatten a winding path center along x = pathCenterX(z)
  const pathX = getTrailX(z);
  const distFromPath = Math.abs(x - pathX);
  const pathFlatten = Math.min(1, Math.max(0, (distFromPath - 1.6) / 4.5));
  return (ridge + rolls * (0.35 + 0.65 * pathFlatten)) - 3.0;
}

export function getTrailX(z) {
  if (z >= -2) return 0;
  return Math.sin((z + 2) * 0.055) * 6.5;
}

/**
 * Step 1: Sunlit Stylized 3D Hillside World (Three.js WebGPU + WebGL2 fallback + TSL).
 * Features rolling green hills, 3,200 GPU wind-swaying grass blades, 450 wildflowers,
 * drifting wind petals, clouds, and a stylized 3D boy sitting on a mossy rock.
 *
 * Scroll Journey:
 *   0.00 - 0.04: Hero establishing shot behind the boy on the sunlit hilltop
 *   0.04 - 0.22: Flies through the Hero typography straight toward and INTO the boy's First-Person POV
 *   0.22 - 1.00: Walks in First-Person POV along the winding flower-lined hillside trail as the sky warms toward golden hour
 */
export default function HillsideWorld({ revealed = true }) {
  const hostRef = useRef(null);
  const revealedRef = useRef(revealed);
  revealedRef.current = revealed;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let renderer = null;
    let resizeObserver = null;

    const scene = new THREE.Scene();
    const skyDayColor = new THREE.Color(0xbce0f5);
    const skyGoldenColor = new THREE.Color(0xf2be8d);
    const fog = new THREE.FogExp2(0xcde5f5, 0.0115);
    scene.fog = fog;
    scene.background = skyDayColor.clone();

    const width = window.innerWidth || 1280;
    const height = window.innerHeight || 800;
    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 220);

    const disposables = [];

    // --- 1. Sunlit Atmospheric Lighting ---
    const hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x4f7d3a, 1.35);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 2.2);
    sunLight.position.set(28, 36, -42);
    scene.add(sunLight);

    // --- 2. TSL Sunlit Sky Dome + Glowing Sun Disc ---
    const skyGeo = new THREE.SphereGeometry(175, 32, 24);
    const skyMat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
    const hNorm = smoothstep(float(-20.0), float(115.0), positionLocal.y);
    skyMat.colorNode = mix(color(0xfbe7c6), color(0x4b93d6), hNorm);
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);
    disposables.push(skyGeo, skyMat);

    const sunGeo = new THREE.CircleGeometry(7.5, 32);
    const sunMat = new THREE.MeshBasicNodeMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const sunMesh = new THREE.Mesh(sunGeo, sunMat);
    sunMesh.position.set(36, 44, -120);
    sunMesh.lookAt(0, 0, 0);
    scene.add(sunMesh);
    disposables.push(sunGeo, sunMat);

    // --- 3. Sculpted Rolling Hillside Terrain With Winding Meadow Trail ---
    const terrainGeo = new THREE.PlaneGeometry(160, 190, 96, 112);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const meadowLight = new THREE.Color(0x6fb04b);
    const meadowDeep = new THREE.Color(0x3f7b37);
    const trailEarth = new THREE.Color(0xc2a882);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i) - 52; // extend far ahead along -Z
      posAttr.setZ(i, vz);
      const vy = getHillHeight(vx, vz);
      posAttr.setY(i, vy);

      const heightBlend = THREE.MathUtils.clamp((vy + 5) / 8, 0, 1);
      tmpCol.copy(meadowDeep).lerp(meadowLight, heightBlend);

      // Paint subtle winding dirt/stone trail ahead of the rock (z < -2.5)
      if (vz < -2.2) {
        const distTrail = Math.abs(vx - getTrailX(vz));
        if (distTrail < 2.3) {
          const trailBlend = 1 - THREE.MathUtils.smoothstep(distTrail, 0.8, 2.3);
          tmpCol.lerp(trailEarth, trailBlend * 0.72);
        }
      }

      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    scene.add(terrainMesh);
    disposables.push(terrainGeo, terrainMat);

    // --- 4. 3,200 GPU Wind-Swaying 3D Grass Blades (InstancedMesh + TSL Wind Shader) ---
    const GRASS_COUNT = 3200;
    const grassGeo = new THREE.ConeGeometry(0.055, 0.68, 3, 1);
    grassGeo.translate(0, 0.34, 0); // pivot at base so tip sways cleanly in the wind!

    const grassMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    const tipFactor = smoothstep(float(0.0), float(0.68), positionLocal.y);
    const windTime = time.mul(prefersReduced ? 0.0 : 2.15);
    const gust1 = sin(positionWorld.x.mul(0.28).add(positionWorld.z.mul(0.22)).add(windTime));
    const gust2 = cos(positionWorld.x.mul(0.55).sub(windTime.mul(1.35))).mul(0.45);
    const windBend = gust1.add(gust2).mul(0.26).mul(tipFactor).mul(tipFactor);

    grassMat.positionNode = vec3(
      positionLocal.x.add(windBend),
      positionLocal.y,
      positionLocal.z.add(windBend.mul(0.45))
    );
    grassMat.colorNode = mix(color(0x366d2f), color(0x9bd662), tipFactor);

    const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, GRASS_COUNT);
    const dummy = new THREE.Object3D();

    let placed = 0;
    let guard = 0;
    while (placed < GRASS_COUNT && guard < GRASS_COUNT * 4) {
      guard++;
      // Concentrate lush grass around the hilltop rock & along the entire valley trail
      const z = 14 - Math.random() * 115;
      const spreadX = z > -6 ? 26 : 34;
      const x = getTrailX(z) + (Math.random() - 0.5) * spreadX;

      // Keep the rock center & dirt trail open
      const distRock = Math.hypot(x, z);
      const distTrail = z < -2.2 ? Math.abs(x - getTrailX(z)) : 99;
      if (distRock < 1.35 || distTrail < 1.35) continue;

      const y = getHillHeight(x, z);
      dummy.position.set(x, y - 0.04, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.18);
      const s = 0.65 + Math.random() * 0.95;
      dummy.scale.set(s, s * (0.85 + Math.random() * 0.55), s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    grassMesh.count = placed;
    grassMesh.instanceMatrix.needsUpdate = true;
    scene.add(grassMesh);
    disposables.push(grassGeo, grassMat);

    // --- 5. 460 Colorful Wildflowers Swaying With the Wind ---
    const FLOWER_COUNT = 460;
    const flowerGeo = new THREE.OctahedronGeometry(0.11, 0);
    flowerGeo.scale(1.15, 0.55, 1.15);
    flowerGeo.translate(0, 0.42, 0);

    const flowerMat = new THREE.MeshBasicNodeMaterial();
    const fBend = sin(positionWorld.x.mul(0.28).add(positionWorld.z.mul(0.22)).add(windTime)).mul(0.19);
    flowerMat.positionNode = vec3(
      positionLocal.x.add(fBend),
      positionLocal.y,
      positionLocal.z.add(fBend.mul(0.45))
    );

    const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWER_COUNT);
    const flowerPalette = [
      new THREE.Color(0xfffbeb), // Daisy white
      new THREE.Color(0xfacc15), // Buttercup yellow
      new THREE.Color(0xfb7185), // Wild poppy coral
      new THREE.Color(0x60a5fa), // Sky cornflower
      new THREE.Color(0xd8b4fe), // Meadow lavender
    ];

    let fPlaced = 0;
    let fGuard = 0;
    while (fPlaced < FLOWER_COUNT && fGuard < FLOWER_COUNT * 4) {
      fGuard++;
      const z = 12 - Math.random() * 105;
      const x = getTrailX(z) + (Math.random() - 0.5) * 24;
      const distRock = Math.hypot(x, z);
      const distTrail = z < -2.2 ? Math.abs(x - getTrailX(z)) : 99;
      if (distRock < 1.4 || distTrail < 1.35) continue;

      const y = getHillHeight(x, z);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.7 + Math.random() * 0.75);
      dummy.updateMatrix();
      flowerMesh.setMatrixAt(fPlaced, dummy.matrix);
      flowerMesh.setColorAt(fPlaced, flowerPalette[fPlaced % flowerPalette.length]);
      fPlaced++;
    }
    flowerMesh.count = fPlaced;
    flowerMesh.instanceMatrix.needsUpdate = true;
    if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
    scene.add(flowerMesh);
    disposables.push(flowerGeo, flowerMat);

    // --- 6. Stylized Drifting Clouds ---
    const cloudGroup = new THREE.Group();
    const cloudGeo = new THREE.DodecahedronGeometry(1, 1);
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
    });
    disposables.push(cloudGeo, cloudMat);

    const clouds = [];
    for (let i = 0; i < 12; i++) {
      const puff = new THREE.Group();
      const blobs = 3 + (i % 3);
      for (let b = 0; b < blobs; b++) {
        const m = new THREE.Mesh(cloudGeo, cloudMat);
        m.position.set((b - blobs / 2) * 2.4, Math.sin(b * 1.4) * 0.65, (b % 2) * 0.8);
        const sc = 1.6 + Math.random() * 1.6;
        m.scale.set(sc * 1.4, sc * 0.68, sc);
        puff.add(m);
      }
      puff.position.set(
        (Math.random() - 0.5) * 110,
        18 + Math.random() * 18,
        -20 - Math.random() * 110
      );
      cloudGroup.add(puff);
      clouds.push({ mesh: puff, speed: 0.35 + Math.random() * 0.45 });
    }
    scene.add(cloudGroup);

    // --- 7. Drifting Wind Petals & Dandelion Seeds ---
    const PETAL_COUNT = 130;
    const petalGeo = new THREE.PlaneGeometry(0.09, 0.055);
    const petalMat = new THREE.MeshBasicNodeMaterial({
      color: 0xfff7ed,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const petals = new THREE.InstancedMesh(petalGeo, petalMat, PETAL_COUNT);
    const petalData = [];
    for (let i = 0; i < PETAL_COUNT; i++) {
      petalData.push({
        x: (Math.random() - 0.5) * 32,
        y: getHillHeight(0, 0) + 0.6 + Math.random() * 6.5,
        z: 10 - Math.random() * 90,
        speedX: 0.9 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
      });
    }
    scene.add(petals);
    disposables.push(petalGeo, petalMat);

    // --- 8. The Mossy Hilltop Rock & Stylized 3D Boy Sitting Peacefully ---
    const rockY = getHillHeight(0, 0);
    const boySpot = new THREE.Group();
    boySpot.position.set(0, rockY, 0);
    scene.add(boySpot);

    // Mossy Rock
    const rockGeo = new THREE.DodecahedronGeometry(1.15, 1);
    rockGeo.scale(1.25, 0.62, 1.05);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x767a74 });
    const rockMesh = new THREE.Mesh(rockGeo, rockMat);
    rockMesh.position.set(0, 0.38, 0);
    rockMesh.rotation.y = 0.4;
    boySpot.add(rockMesh);

    const mossGeo = new THREE.CylinderGeometry(0.82, 0.98, 0.16, 7);
    const mossMat = new THREE.MeshLambertMaterial({ color: 0x4f8a42 });
    const mossMesh = new THREE.Mesh(mossGeo, mossMat);
    mossMesh.position.set(0, 0.86, 0);
    boySpot.add(mossMesh);
    disposables.push(rockGeo, rockMat, mossGeo, mossMat);

    // Stylized 3D Boy Seated on the Rock Facing Out Over the Valley (-Z)
    const boyGroup = new THREE.Group();
    boyGroup.position.set(0, 0.94, 0.05);
    boySpot.add(boyGroup);

    const shirtMat = new THREE.MeshLambertMaterial({ color: 0xf4f1ea });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x2b3a4a });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xd9a077 });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 });
    const scarfMat = new THREE.MeshLambertMaterial({ color: 0xd9533c });
    disposables.push(shirtMat, pantsMat, skinMat, hairMat, scarfMat);

    // Torso
    const torsoGeo = new THREE.CapsuleGeometry(0.24, 0.42, 6, 12);
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.set(0, 0.48, 0);
    torso.rotation.x = -0.08; // relaxed slight lean forward looking at valley
    boyGroup.add(torso);

    // Head & Hair
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.96, -0.05);
    const headGeo = new THREE.SphereGeometry(0.21, 14, 14);
    const head = new THREE.Mesh(headGeo, skinMat);
    headGroup.add(head);

    const hairGeo = new THREE.SphereGeometry(0.225, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 0.03, 0.02);
    hair.rotation.x = 0.15;
    headGroup.add(hair);
    boyGroup.add(headGroup);

    // Seated Legs (thighs forward toward -Z, calves hanging over rock edge)
    const thighGeo = new THREE.CapsuleGeometry(0.095, 0.34, 4, 8);
    const calfGeo = new THREE.CapsuleGeometry(0.08, 0.36, 4, 8);
    [-0.13, 0.13].forEach((sideX) => {
      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.set(sideX, 0.1, -0.22);
      thigh.rotation.x = Math.PI / 2;
      boyGroup.add(thigh);

      const calf = new THREE.Mesh(calfGeo, pantsMat);
      calf.position.set(sideX, -0.15, -0.44);
      calf.rotation.x = 0.16;
      boyGroup.add(calf);
    });

    // Relaxed Arms Resting on Rock
    const armGeo = new THREE.CapsuleGeometry(0.072, 0.36, 4, 8);
    [-0.27, 0.27].forEach((sideX) => {
      const arm = new THREE.Mesh(armGeo, shirtMat);
      arm.position.set(sideX, 0.36, 0.06);
      arm.rotation.z = sideX > 0 ? -0.24 : 0.24;
      arm.rotation.x = 0.22;
      boyGroup.add(arm);
    });

    // Wind-Fluttering Scarf Tail Behind Shoulder
    const scarfCollarGeo = new THREE.TorusGeometry(0.18, 0.055, 8, 16);
    const scarfCollar = new THREE.Mesh(scarfCollarGeo, scarfMat);
    scarfCollar.position.set(0, 0.74, -0.02);
    scarfCollar.rotation.x = Math.PI / 2;
    boyGroup.add(scarfCollar);

    const scarfTailGeo = new THREE.BoxGeometry(0.14, 0.04, 0.58);
    scarfTailGeo.translate(0, 0, 0.29);
    const scarfTail = new THREE.Mesh(scarfTailGeo, scarfMat);
    scarfTail.position.set(0.14, 0.72, 0.1);
    boyGroup.add(scarfTail);

    disposables.push(torsoGeo, headGeo, hairGeo, thighGeo, calfGeo, armGeo, scarfCollarGeo, scarfTailGeo);

    // --- Scroll & Mouse State ---
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };
    let targetProgress = 0;
    let currentProgress = 0;
    let revealBlend = revealedRef.current ? 1 : 0;

    const updateScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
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

    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    updateScroll();

    const startTime = performance.now();
    const heroCamPos = new THREE.Vector3(0.4, rockY + 2.95, 8.2);
    const boyEyePos = new THREE.Vector3(0, rockY + 1.92, 0.0);
    const heroLookTarget = new THREE.Vector3(0, rockY + 1.55, -18);
    const povLookTarget = new THREE.Vector3(0, rockY + 1.45, -24);
    const camPos = new THREE.Vector3();
    const lookAtPos = new THREE.Vector3();

    const initRenderer = async () => {
      try {
        const r = new THREE.WebGPURenderer({ antialias: true });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        r.setSize(window.innerWidth, window.innerHeight);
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
          if (!renderer || disposed) return;
          const w = host.clientWidth || window.innerWidth;
          const h = host.clientHeight || window.innerHeight;
          if (w < 2 || h < 2) return;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
          updateScroll();
        };

        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(host);
        window.addEventListener('resize', handleResize, { passive: true });

        renderer.setAnimationLoop(() => {
          if (disposed) return;
          if ((host.clientWidth || 0) < 2 || (host.clientHeight || 0) < 2) return;

          const elapsed = (performance.now() - startTime) * 0.001;
          const targetReveal = revealedRef.current ? 1 : 0;
          revealBlend += (targetReveal - revealBlend) * 0.035;

          currentMouse.x += (targetMouse.x - currentMouse.x) * 0.05;
          currentMouse.y += (targetMouse.y - currentMouse.y) * 0.05;
          currentProgress += (targetProgress - currentProgress) * (prefersReduced ? 0.35 : 0.055);

          // Animate the boy breathing + scarf fluttering in the hill breeze
          if (!prefersReduced) {
            torso.scale.y = 1 + Math.sin(elapsed * 1.8) * 0.018;
            headGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.09;
            scarfTail.rotation.y = 0.25 + Math.sin(elapsed * 4.2) * 0.26;
            scarfTail.rotation.x = 0.1 + Math.cos(elapsed * 3.4) * 0.14;

            // Drift clouds gently across sky
            for (let i = 0; i < clouds.length; i++) {
              clouds[i].mesh.position.x += clouds[i].speed * 0.012;
              if (clouds[i].mesh.position.x > 65) clouds[i].mesh.position.x = -65;
            }

            // Blow petals & dandelion seeds across the meadow
            for (let i = 0; i < PETAL_COUNT; i++) {
              const p = petalData[i];
              const px = ((p.x + elapsed * p.speedX + 20) % 40) - 20;
              const py = p.y + Math.sin(elapsed * 1.4 + p.phase) * 0.45;
              dummy.position.set(px, py, p.z);
              dummy.rotation.set(elapsed * 1.2 + p.phase, elapsed * 0.9, p.phase);
              dummy.scale.setScalar(1);
              dummy.updateMatrix();
              petals.setMatrixAt(i, dummy.matrix);
            }
            petals.instanceMatrix.needsUpdate = true;
          }

          // --- 3-Stage Camera Choreography ---
          // Stage 1 (0.00 -> 0.22): Fly through Hero directly toward & INTO the boy's eyes
          // Stage 2 (0.22 -> 1.00): First-Person POV walk along the winding flower-lined trail!
          const povEnterT = THREE.MathUtils.smoothstep(currentProgress, 0.01, 0.21);
          const walkT = Math.max(0, (currentProgress - 0.21) / 0.79);

          if (walkT <= 0.0001) {
            const introBack = (1 - revealBlend) * 3.8;
            camPos.lerpVectors(heroCamPos, boyEyePos, povEnterT);
            camPos.z += introBack;
            camPos.x += currentMouse.x * (0.45 * (1 - povEnterT * 0.6));
            camPos.y += currentMouse.y * 0.22;

            lookAtPos.lerpVectors(heroLookTarget, povLookTarget, povEnterT);
            lookAtPos.x += currentMouse.x * 1.6;
            lookAtPos.y += currentMouse.y * 0.9;
          } else {
            // Smooth First-Person Walk along the winding valley path
            const z = -walkT * 82;
            const x = getTrailX(z);
            const standRise = THREE.MathUtils.smoothstep(walkT, 0, 0.06) * 0.35;
            const headBob = prefersReduced ? 0 : Math.sin(walkT * 88) * 0.065;
            const groundY = getHillHeight(x, z);

            camPos.set(x, groundY + 1.65 + standRise + headBob, z);

            const aheadZ = z - 14;
            const aheadX = getTrailX(aheadZ);
            const aheadY = getHillHeight(aheadX, aheadZ) + 1.55;

            // Mouse free-look in First-Person POV
            lookAtPos.set(
              aheadX + currentMouse.x * 4.8,
              aheadY + currentMouse.y * 2.4,
              aheadZ
            );
          }

          // Hide the boy's 3D mesh right as the camera enters his eyes so nothing clips the lens
          boyGroup.visible = povEnterT < 0.84;

          // Gently warm the afternoon sky/fog toward golden hour as you walk deeper down the trail
          const goldenFactor = THREE.MathUtils.smoothstep(walkT, 0.25, 0.95);
          fog.color.copy(skyDayColor).lerp(skyGoldenColor, goldenFactor * 0.65);
          scene.background.copy(fog.color);

          camera.position.copy(camPos);
          camera.lookAt(lookAtPos);

          renderer.render(scene, camera);
        });
      } catch {
        // Degrade gracefully to sunlit CSS gradient if WebGPU/WebGL is unavailable
      }
    };

    initRenderer();

    return () => {
      disposed = true;
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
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
      className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#4b93d6] via-[#b9dff5] to-[#5ea347]"
    />
  );
}
