import React, { useEffect, useRef } from 'react';
import * as THREE from 'three/webgpu';

const INK_COLOR = 0x161420;

const ROOM_VIEWS = {
  porch: {
    cam: new THREE.Vector3(0.05, 1.72, 5.15),
    look: new THREE.Vector3(0.15, 1.65, 0.0),
    oggyPos: new THREE.Vector3(0, 0, -1.05),
    oggyRotY: 0,
    sky: 0x6ec6ff,
  },
  porch_open: {
    cam: new THREE.Vector3(0.0, 1.7, 4.15),
    look: new THREE.Vector3(0.0, 1.55, -0.4),
    oggyPos: new THREE.Vector3(0, 0, -0.55),
    oggyRotY: 0,
    sky: 0x6ec6ff,
  },
  living: {
    cam: new THREE.Vector3(-2.4, 1.85, -5.2),
    look: new THREE.Vector3(-0.6, 1.5, -10.8),
    oggyPos: new THREE.Vector3(-1.85, 0, -9.8),
    oggyRotY: 0.45,
    sky: 0xb9a4f0,
  },
  kitchen: {
    cam: new THREE.Vector3(13.6, 1.88, -5.2),
    look: new THREE.Vector3(15.6, 1.62, -10.8),
    oggyPos: new THREE.Vector3(13.9, 0, -9.8),
    oggyRotY: 0.35,
    sky: 0xa8e6cf,
  },
  hallway: {
    cam: new THREE.Vector3(13.8, 1.85, -20.6),
    look: new THREE.Vector3(15.5, 1.7, -26.5),
    oggyPos: new THREE.Vector3(13.7, 0, -25.4),
    oggyRotY: 0.42,
    sky: 0xc5b3f2,
  },
  phone: {
    cam: new THREE.Vector3(-2.1, 1.8, -20.6),
    look: new THREE.Vector3(-0.4, 1.55, -26.2),
    oggyPos: new THREE.Vector3(-1.85, 0, -25.4),
    oggyRotY: 0.42,
    sky: 0xb79ced,
  },
};

/**
 * Interactive First-Person 3D Cartoon House of Oggy (*Oggy and the Cockroaches*).
 * Built with Three.js WebGPU (automatic WebGL2 fallback), bold pastel cartoon shading,
 * crisp comic ink outlines, clickable 3D Doorbell, animated 3D Oggy, and Joey/Marky/Dee Dee!
 */
export default function OggyWorld({
  room = 'porch',
  doorOpen = false,
  talking = false,
  onRingDoorbell,
  onDoorbellScreenPos,
}) {
  const hostRef = useRef(null);
  const stateRef = useRef({ room, doorOpen, talking });
  stateRef.current = { room, doorOpen, talking };
  const callbacksRef = useRef({ onRingDoorbell, onDoorbellScreenPos });
  callbacksRef.current = { onRingDoorbell, onDoorbellScreenPos };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let renderer = null;
    let resizeObserver = null;

    const scene = new THREE.Scene();
    const bgCol = new THREE.Color(0x6ec6ff);
    scene.background = bgCol;

    const width = host.clientWidth || window.innerWidth || 1280;
    const height = host.clientHeight || window.innerHeight || 800;
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 140);
    camera.position.copy(ROOM_VIEWS.porch.cam);
    camera.lookAt(ROOM_VIEWS.porch.look);

    const disposables = [];
    const inkMat = new THREE.MeshBasicMaterial({ color: INK_COLOR, side: THREE.BackSide });
    disposables.push(inkMat);

    // Helper: creates a flat-bright cartoon mesh with crisp black comic outline
    const makeToon = (geo, hex, outlineScale = 1.045) => {
      const mat = new THREE.MeshLambertMaterial({ color: hex });
      disposables.push(geo, mat);
      const group = new THREE.Group();
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      if (outlineScale > 1) {
        const outline = new THREE.Mesh(geo, inkMat);
        outline.scale.setScalar(outlineScale);
        group.add(outline);
      }
      return { group, mesh, mat };
    };

    // --- Bright Cheerful Cartoon Lighting ---
    const hemi = new THREE.HemisphereLight(0xffffff, 0xd8c8ff, 1.35);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff9e6, 1.45);
    sun.position.set(12, 22, 16);
    scene.add(sun);

    // =========================================================================
    // 1. FRONT PORCH & OGGY'S ICONIC LAVENDER HOUSE EXTERIOR (z = 0)
    // =========================================================================
    const exterior = new THREE.Group();
    scene.add(exterior);

    // Vibrant Cartoon Lime Lawn
    const lawn = makeToon(new THREE.PlaneGeometry(54, 42), 0x7ed957, 1);
    lawn.group.rotation.x = -Math.PI / 2;
    lawn.group.position.set(0, -0.02, 14);
    exterior.add(lawn.group);

    // Stepping Stone Path to Front Door
    [1.6, 3.0, 4.4, 5.8].forEach((sz, idx) => {
      const stone = makeToon(new THREE.CylinderGeometry(0.62, 0.68, 0.08, 10), 0xffe5b4, 1.06);
      stone.group.position.set((idx % 2 === 0 ? 1 : -1) * 0.14, 0.02, sz);
      exterior.add(stone.group);
    });

    // White Picket Fence Flanking Porch
    for (let side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const post = makeToon(new THREE.BoxGeometry(0.24, 1.15, 0.1), 0xfffdf7, 1.08);
        post.group.position.set(side * (2.6 + i * 0.65), 0.58, 3.2);
        exterior.add(post.group);
      }
      const rail = makeToon(new THREE.BoxGeometry(3.8, 0.14, 0.08), 0xfffdf7, 1.04);
      rail.group.position.set(side * 4.2, 0.65, 3.15);
      exterior.add(rail.group);
    }

    // House Facade (Iconic Lavender/Purple Walls around Doorway Opening)
    const wallLeft = makeToon(new THREE.BoxGeometry(4.2, 5.2, 0.5), 0x9b7ede, 1.015);
    wallLeft.group.position.set(-3.0, 2.6, 0);
    exterior.add(wallLeft.group);

    const wallRight = makeToon(new THREE.BoxGeometry(4.2, 5.2, 0.5), 0x9b7ede, 1.015);
    wallRight.group.position.set(3.0, 2.6, 0);
    exterior.add(wallRight.group);

    const wallTop = makeToon(new THREE.BoxGeometry(10.2, 2.2, 0.5), 0x9b7ede, 1.015);
    wallTop.group.position.set(0, 4.1, 0);
    exterior.add(wallTop.group);

    // Bright Red Pitched Cartoon Roof + Quirky Chimney
    const roofGeo = new THREE.ConeGeometry(7.8, 3.6, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = makeToon(roofGeo, 0xe84545, 1.02);
    roof.group.position.set(0, 6.8, -1.6);
    exterior.add(roof.group);

    const chimney = makeToon(new THREE.BoxGeometry(0.85, 2.0, 0.85), 0xd64545, 1.05);
    chimney.group.position.set(2.4, 7.2, -1.2);
    chimney.group.rotation.z = -0.09; // quirky cartoon tilt!
    exterior.add(chimney.group);

    // Cream Door Frame & Porch Step
    const frameTop = makeToon(new THREE.BoxGeometry(2.15, 0.22, 0.62), 0xfff8e7, 1.05);
    frameTop.group.position.set(0, 3.05, 0.02);
    exterior.add(frameTop.group);

    [-1.0, 1.0].forEach((fx) => {
      const jamb = makeToon(new THREE.BoxGeometry(0.2, 3.1, 0.62), 0xfff8e7, 1.05);
      jamb.group.position.set(fx, 1.55, 0.02);
      exterior.add(jamb.group);
    });

    const step = makeToon(new THREE.BoxGeometry(2.8, 0.24, 1.1), 0xe6d5b8, 1.04);
    step.group.position.set(0, 0.1, 0.65);
    exterior.add(step.group);

    // Cute Cartoon Windows Flanking the Door
    [-3.1, 3.1].forEach((wx) => {
      const win = makeToon(new THREE.BoxGeometry(1.4, 1.4, 0.18), 0xa8e6ff, 1.06);
      win.group.position.set(wx, 2.35, 0.26);
      exterior.add(win.group);
      const sill = makeToon(new THREE.BoxGeometry(1.65, 0.18, 0.3), 0xfff8e7, 1.06);
      sill.group.position.set(wx, 1.62, 0.32);
      exterior.add(sill.group);
    });

    // Puffy Cartoon Clouds in Exterior Sky
    const cloudGeo = new THREE.SphereGeometry(1, 12, 10);
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    disposables.push(cloudGeo, cloudMat);
    const clouds = [];
    [
      [-7, 9.5, -14],
      [6, 10.5, -18],
      [-2, 11.2, -22],
      [11, 8.8, -12],
    ].forEach(([cx, cy, cz], idx) => {
      const c = new THREE.Group();
      for (let b = 0; b < 3; b++) {
        const m = new THREE.Mesh(cloudGeo, cloudMat);
        m.position.set((b - 1) * 1.3, b === 1 ? 0.4 : 0, 0);
        m.scale.set(1.4, 0.85, 0.9);
        c.add(m);
      }
      c.position.set(cx, cy, cz);
      exterior.add(c);
      clouds.push({ mesh: c, speed: 0.22 + idx * 0.06 });
    });

    // --- Hinged Iconic Front Door ---
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.9, 0.12, 0.05);
    exterior.add(doorPivot);

    const doorPanel = makeToon(new THREE.BoxGeometry(1.8, 2.86, 0.16), 0x8c4a27, 1.03);
    doorPanel.group.position.set(0.9, 1.43, 0);
    doorPivot.add(doorPanel.group);

    // Decorative cartoon inset panels on the door
    [2.1, 0.78].forEach((py) => {
      const inset = makeToon(new THREE.BoxGeometry(1.22, 0.92, 0.2), 0x733b1d, 1.04);
      inset.group.position.set(0.9, py, 0.01);
      doorPivot.add(inset.group);
    });

    // Round Bright-Gold Doorknob
    const knob = makeToon(new THREE.SphereGeometry(0.12, 12, 12), 0xffd93d, 1.18);
    knob.group.position.set(1.56, 1.35, 0.16);
    doorPivot.add(knob.group);

    // --- Interactive Glowing 3D Doorbell Button (Right of Door) ---
    const bellGroup = new THREE.Group();
    bellGroup.position.set(1.38, 1.56, 0.28);
    exterior.add(bellGroup);

    const bellPlate = makeToon(new THREE.BoxGeometry(0.28, 0.42, 0.1), 0xfff8e7, 1.12);
    bellGroup.add(bellPlate.group);

    const bellBtn = makeToon(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 16), 0xff3b3b, 1.2);
    bellBtn.group.rotation.x = Math.PI / 2;
    bellBtn.group.position.set(0, 0, 0.06);
    bellGroup.add(bellBtn.group);

    const bellGlowGeo = new THREE.RingGeometry(0.14, 0.22, 24);
    const bellGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const bellGlow = new THREE.Mesh(bellGlowGeo, bellGlowMat);
    bellGlow.position.set(0, 0, 0.08);
    bellGroup.add(bellGlow);
    disposables.push(bellGlowGeo, bellGlowMat);

    // Invisible generous hit-sphere for easy 3D clicking on the doorbell
    const bellHitGeo = new THREE.SphereGeometry(0.45, 10, 10);
    const bellHitMat = new THREE.MeshBasicMaterial({ visible: false });
    const bellHitMesh = new THREE.Mesh(bellHitGeo, bellHitMat);
    bellGroup.add(bellHitMesh);
    disposables.push(bellHitGeo, bellHitMat);

    // =========================================================================
    // 2. 3D CARTOON OGGY (Blue Cat, Big Red Nose, White Belly/Paws, Expressive Eyes)
    // =========================================================================
    const oggy = new THREE.Group();
    oggy.position.copy(ROOM_VIEWS.porch.oggyPos);
    scene.add(oggy);

    // Sky-Blue Pear Torso
    const oggyBody = makeToon(new THREE.CapsuleGeometry(0.42, 0.62, 8, 14), 0x4ea8de, 1.07);
    oggyBody.group.position.set(0, 0.92, 0);
    oggy.add(oggyBody.group);

    // White Belly Patch
    const belly = makeToon(new THREE.SphereGeometry(0.35, 14, 14), 0xffffff, 1);
    belly.group.scale.set(0.85, 1.22, 0.55);
    belly.group.position.set(0, 0.86, 0.26);
    oggy.add(belly.group);

    // Cartoon Legs & White Paws
    [-0.2, 0.2].forEach((lx) => {
      const leg = makeToon(new THREE.CapsuleGeometry(0.11, 0.34, 6, 10), 0x4ea8de, 1.1);
      leg.group.position.set(lx, 0.32, 0);
      oggy.add(leg.group);

      const paw = makeToon(new THREE.SphereGeometry(0.14, 10, 10), 0xffffff, 1.12);
      paw.group.scale.set(1, 0.65, 1.35);
      paw.group.position.set(lx, 0.1, 0.08);
      oggy.add(paw.group);
    });

    // Waving Right Arm & Relaxed Left Arm
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.42, 1.22, 0);
    oggy.add(rightArmPivot);
    const rArm = makeToon(new THREE.CapsuleGeometry(0.095, 0.44, 6, 10), 0x4ea8de, 1.1);
    rArm.group.position.set(0.16, 0.16, 0.08);
    rArm.group.rotation.z = -0.65;
    rightArmPivot.add(rArm.group);
    const rPaw = makeToon(new THREE.SphereGeometry(0.12, 10, 10), 0xffffff, 1.14);
    rPaw.group.position.set(0.36, 0.38, 0.12);
    rightArmPivot.add(rPaw.group);

    const lArm = makeToon(new THREE.CapsuleGeometry(0.095, 0.42, 6, 10), 0x4ea8de, 1.1);
    lArm.group.position.set(-0.48, 0.94, 0.05);
    lArm.group.rotation.z = 0.25;
    oggy.add(lArm.group);
    const lPaw = makeToon(new THREE.SphereGeometry(0.115, 10, 10), 0xffffff, 1.14);
    lPaw.group.position.set(-0.56, 0.68, 0.08);
    oggy.add(lPaw.group);

    // Oggy's Expressive Head
    const oggyHead = new THREE.Group();
    oggyHead.position.set(0, 1.68, 0.02);
    oggy.add(oggyHead);

    const headSphere = makeToon(new THREE.SphereGeometry(0.42, 16, 14), 0x4ea8de, 1.07);
    headSphere.group.scale.set(1.12, 0.96, 0.95);
    oggyHead.add(headSphere.group);

    // Pointy Cat Ears
    [-0.28, 0.28].forEach((ex) => {
      const ear = makeToon(new THREE.ConeGeometry(0.16, 0.44, 6), 0x4ea8de, 1.12);
      ear.group.position.set(ex, 0.44, -0.02);
      ear.group.rotation.z = ex > 0 ? -0.22 : 0.22;
      oggyHead.add(ear.group);

      const innerEar = makeToon(new THREE.ConeGeometry(0.08, 0.24, 6), 0xff9ebb, 1);
      innerEar.group.position.set(ex, 0.41, 0.06);
      innerEar.group.rotation.z = ex > 0 ? -0.22 : 0.22;
      oggyHead.add(innerEar.group);
    });

    // Big Expressive Oval White Eyes + Black Pupils
    const eyesGroup = new THREE.Group();
    oggyHead.add(eyesGroup);
    [-0.14, 0.14].forEach((ex) => {
      const eyeWhite = makeToon(new THREE.SphereGeometry(0.13, 12, 12), 0xffffff, 1.12);
      eyeWhite.group.scale.set(0.88, 1.25, 0.55);
      eyeWhite.group.position.set(ex, 0.12, 0.34);
      eyesGroup.add(eyeWhite.group);

      const pupil = makeToon(new THREE.SphereGeometry(0.055, 10, 10), 0x111111, 1);
      pupil.group.position.set(ex * 0.95, 0.11, 0.41);
      eyesGroup.add(pupil.group);
    });

    // Iconic Big Shiny Red Oval Nose!
    const redNose = makeToon(new THREE.SphereGeometry(0.155, 14, 14), 0xff2e3b, 1.14);
    redNose.group.scale.set(1.22, 0.88, 0.95);
    redNose.group.position.set(0, -0.03, 0.44);
    oggyHead.add(redNose.group);

    // Friendly Cartoon Smile / Muzzle Cheeks
    const muzzle = makeToon(new THREE.SphereGeometry(0.24, 12, 12), 0x89c2e8, 1);
    muzzle.group.scale.set(1.3, 0.72, 0.65);
    muzzle.group.position.set(0, -0.15, 0.32);
    oggyHead.add(muzzle.group);

    // Curling Tail
    const tail = makeToon(new THREE.CapsuleGeometry(0.06, 0.68, 6, 8), 0x4ea8de, 1.14);
    tail.group.position.set(0, 0.55, -0.46);
    tail.group.rotation.x = -0.6;
    oggy.add(tail.group);

    // =========================================================================
    // 3. LIVING ROOM (x = 0, z = -10): Mustard Couch & Retro CRT TV
    // =========================================================================
    const living = new THREE.Group();
    living.position.set(0, 0, -10);
    scene.add(living);

    const lrFloor = makeToon(new THREE.BoxGeometry(12, 0.2, 10), 0xf4a261, 1);
    lrFloor.group.position.set(0, -0.1, 0);
    living.add(lrFloor.group);

    const lrRug = makeToon(new THREE.CylinderGeometry(3.2, 3.2, 0.06, 20), 0x7b2cbf, 1.03);
    lrRug.group.position.set(0, 0.02, 0.4);
    living.add(lrRug.group);

    const lrBackWall = makeToon(new THREE.BoxGeometry(12, 5.4, 0.3), 0xb9a4f0, 1);
    lrBackWall.group.position.set(0, 2.7, -4.5);
    living.add(lrBackWall.group);

    // Oggy's Iconic Chunky Mustard-Yellow Couch
    const couchBase = makeToon(new THREE.BoxGeometry(3.8, 0.75, 1.4), 0xffb703, 1.04);
    couchBase.group.position.set(-2.4, 0.45, -2.5);
    couchBase.group.rotation.y = 0.25;
    living.add(couchBase.group);

    const couchBack = makeToon(new THREE.BoxGeometry(3.8, 1.25, 0.45), 0xfb8500, 1.04);
    couchBack.group.position.set(-2.55, 1.22, -3.05);
    couchBack.group.rotation.y = 0.25;
    living.add(couchBack.group);

    // Chunky Retro CRT TV with Bunny-Ear Antennas
    const tvStand = makeToon(new THREE.BoxGeometry(2.2, 0.8, 1.1), 0x8c4a27, 1.05);
    tvStand.group.position.set(1.5, 0.4, -2.6);
    tvStand.group.rotation.y = -0.35;
    living.add(tvStand.group);

    const tvBox = makeToon(new THREE.BoxGeometry(2.0, 1.5, 1.2), 0x4a4e69, 1.05);
    tvBox.group.position.set(1.5, 1.55, -2.6);
    tvBox.group.rotation.y = -0.35;
    living.add(tvBox.group);

    const tvScreen = makeToon(new THREE.BoxGeometry(1.58, 1.08, 0.08), 0x80ffdb, 1.05);
    tvScreen.group.position.set(1.28, 1.58, -2.02);
    tvScreen.group.rotation.y = -0.35;
    living.add(tvScreen.group);

    [-0.35, 0.35].forEach((ax) => {
      const ant = makeToon(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 6), 0x22223b, 1.2);
      ant.group.position.set(1.5 + ax * 0.7, 2.65, -2.6);
      ant.group.rotation.z = ax > 0 ? -0.45 : 0.45;
      living.add(ant.group);
    });

    // =========================================================================
    // 4. KITCHEN & GIANT FRIDGE + JOEY, MARKY & DEE DEE (x = 16, z = -10)
    // =========================================================================
    const kitchen = new THREE.Group();
    kitchen.position.set(16, 0, -10);
    scene.add(kitchen);

    const kFloor = makeToon(new THREE.BoxGeometry(12, 0.2, 10), 0xa8e6cf, 1);
    kFloor.group.position.set(0, -0.1, 0);
    kitchen.add(kFloor.group);

    const kWall = makeToon(new THREE.BoxGeometry(12, 5.4, 0.3), 0xfff3b0, 1);
    kWall.group.position.set(0, 2.7, -4.5);
    kitchen.add(kWall.group);

    // Kitchen Counter
    const counter = makeToon(new THREE.BoxGeometry(4.2, 1.2, 1.4), 0xffd166, 1.04);
    counter.group.position.set(1.8, 0.6, -2.9);
    kitchen.add(counter.group);

    // Giant Humming Cartoon Fridge
    const fridgeBody = makeToon(new THREE.BoxGeometry(1.9, 3.3, 1.5), 0xf8f9fa, 1.04);
    fridgeBody.group.position.set(-1.3, 1.65, -3.0);
    kitchen.add(fridgeBody.group);

    const fridgeInterior = makeToon(new THREE.BoxGeometry(1.6, 2.9, 0.1), 0x90e0ef, 1);
    fridgeInterior.group.position.set(-1.3, 1.65, -2.23);
    kitchen.add(fridgeInterior.group);

    const fridgeDoorPivot = new THREE.Group();
    fridgeDoorPivot.position.set(-2.25, 1.65, -2.22);
    kitchen.add(fridgeDoorPivot);
    const fridgeDoor = makeToon(new THREE.BoxGeometry(1.9, 3.26, 0.16), 0xffffff, 1.04);
    fridgeDoor.group.position.set(0.95, 0, 0);
    fridgeDoorPivot.add(fridgeDoor.group);
    const fridgeHandle = makeToon(new THREE.BoxGeometry(0.12, 0.7, 0.18), 0xadb5bd, 1.15);
    fridgeHandle.group.position.set(1.72, 0.2, 0.14);
    fridgeDoorPivot.add(fridgeHandle.group);

    // Cute Stylized 3D Cockroaches on the Counter: Joey, Marky & Dee Dee!
    const roaches = [];
    [
      { name: 'Joey', x: 0.75, bodyCol: 0x9d4edd, headCol: 0xff6b9d, scaleY: 0.9 },
      { name: 'Marky', x: 1.75, bodyCol: 0x52b788, headCol: 0x95d5b2, scaleY: 1.28 },
      { name: 'DeeDee', x: 2.75, bodyCol: 0x4895ef, headCol: 0xf77f00, scaleY: 0.95 },
    ].forEach((r, idx) => {
      const rg = new THREE.Group();
      rg.position.set(r.x, 1.38, -2.6);
      const rb = makeToon(new THREE.CapsuleGeometry(0.16, 0.28 * r.scaleY, 6, 10), r.bodyCol, 1.15);
      rb.group.position.set(0, 0.22 * r.scaleY, 0);
      rg.add(rb.group);
      const rh = makeToon(new THREE.SphereGeometry(0.17, 10, 10), r.headCol, 1.15);
      rh.group.position.set(0, 0.48 * r.scaleY, 0.05);
      rg.add(rh.group);
      [-0.08, 0.08].forEach((ax) => {
        const ant = makeToon(new THREE.CylinderGeometry(0.015, 0.015, 0.32, 5), 0x161420, 1);
        ant.group.position.set(ax, 0.72 * r.scaleY, 0.05);
        ant.group.rotation.z = ax > 0 ? -0.35 : 0.35;
        rg.add(ant.group);
      });
      kitchen.add(rg);
      roaches.push({ mesh: rg, baseY: 1.38, phase: idx * 2.1 });
    });

    // =========================================================================
    // 5. QUIRKY HALLWAY & STAIRCASE (x = 16, z = -26)
    // =========================================================================
    const hallway = new THREE.Group();
    hallway.position.set(16, 0, -26);
    scene.add(hallway);

    const hFloor = makeToon(new THREE.BoxGeometry(12, 0.2, 10), 0xe0aaff, 1);
    hFloor.group.position.set(0, -0.1, 0);
    hallway.add(hFloor.group);

    const hWall = makeToon(new THREE.BoxGeometry(12, 5.4, 0.3), 0xc77dff, 1);
    hWall.group.position.set(0, 2.7, -4.5);
    hallway.add(hWall.group);

    // 4 Colorful Framed Cartoon Wall Portraits (representing your 4 career roles!)
    const frameColors = [0xffd166, 0x06d6a0, 0x118ab2, 0xef476f];
    frameColors.forEach((fc, idx) => {
      const frame = makeToon(new THREE.BoxGeometry(1.15, 1.45, 0.12), 0xfff8e7, 1.07);
      frame.group.position.set(-2.6 + idx * 1.55, 2.35 + (idx % 2 === 0 ? 0.12 : -0.12), -4.28);
      frame.group.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.04;
      hallway.add(frame.group);

      const art = makeToon(new THREE.BoxGeometry(0.88, 1.15, 0.15), fc, 1);
      art.group.position.copy(frame.group.position);
      art.group.rotation.copy(frame.group.rotation);
      hallway.add(art.group);
    });

    // Iconic Red-Carpeted Staircase Rising on the Right
    for (let s = 0; s < 6; s++) {
      const stair = makeToon(new THREE.BoxGeometry(1.9, 0.35, 0.7), 0xe63946, 1.05);
      stair.group.position.set(3.4, 0.18 + s * 0.36, -1.2 - s * 0.55);
      hallway.add(stair.group);
    }

    // =========================================================================
    // 6. RETRO ROTARY TELEPHONE CORNER (x = 0, z = -26)
    // =========================================================================
    const phoneRoom = new THREE.Group();
    phoneRoom.position.set(0, 0, -26);
    scene.add(phoneRoom);

    const pFloor = makeToon(new THREE.BoxGeometry(12, 0.2, 10), 0xffcdb2, 1);
    pFloor.group.position.set(0, -0.1, 0);
    phoneRoom.add(pFloor.group);

    const pWall = makeToon(new THREE.BoxGeometry(12, 5.4, 0.3), 0xb79ced, 1);
    pWall.group.position.set(0, 2.7, -4.5);
    phoneRoom.add(pWall.group);

    // Bright Yellow Round Side Table
    const tableTop = makeToon(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 16), 0xffd166, 1.06);
    tableTop.group.position.set(1.2, 1.05, -2.8);
    phoneRoom.add(tableTop.group);
    const tableLeg = makeToon(new THREE.CylinderGeometry(0.14, 0.28, 1.05, 10), 0x8c4a27, 1.08);
    tableLeg.group.position.set(1.2, 0.52, -2.8);
    phoneRoom.add(tableLeg.group);

    // Oggy's Chunky Bright-Red Retro Rotary Telephone!
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(1.2, 1.28, -2.8);
    phoneRoom.add(phoneGroup);

    const phoneBase = makeToon(new THREE.BoxGeometry(0.62, 0.34, 0.52), 0xff3b3b, 1.1);
    phoneGroup.add(phoneBase.group);

    const dial = makeToon(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), 0xfff8e7, 1.12);
    dial.group.rotation.x = Math.PI / 3;
    dial.group.position.set(0, 0.04, 0.26);
    phoneGroup.add(dial.group);

    const handset = makeToon(new THREE.CapsuleGeometry(0.085, 0.62, 6, 10), 0xff3b3b, 1.12);
    handset.group.rotation.z = Math.PI / 2;
    handset.group.position.set(0, 0.28, 0);
    phoneGroup.add(handset.group);

    // --- Raycasting for Clicking the 3D Doorbell Directly ---
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };

    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (stateRef.current.room === 'porch' && !stateRef.current.doorOpen) {
        pointerNdc.set(targetMouse.x, targetMouse.y);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObject(bellHitMesh, false);
        host.style.cursor = hits.length > 0 ? 'pointer' : 'default';
      } else {
        host.style.cursor = 'default';
      }
    };

    const onClick = (e) => {
      if (stateRef.current.room !== 'porch' || stateRef.current.doorOpen) return;
      const rect = host.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -(((e.clientY - rect.top) / rect.height) * 2 - 1)
      );
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.intersectObject(bellHitMesh, false).length > 0) {
        callbacksRef.current.onRingDoorbell?.();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('click', onClick);

    const curCam = ROOM_VIEWS.porch.cam.clone();
    const curLook = ROOM_VIEWS.porch.look.clone();
    const bellWorld = new THREE.Vector3();
    const projected = new THREE.Vector3();
    const targetSky = new THREE.Color();
    const startTime = performance.now();

    const initRenderer = async () => {
      try {
        const r = new THREE.WebGPURenderer({ antialias: true });
        r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        r.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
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
        };

        resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(host);
        window.addEventListener('resize', handleResize, { passive: true });

        renderer.setAnimationLoop(() => {
          if (disposed) return;
          const w = host.clientWidth || 0;
          const h = host.clientHeight || 0;
          if (w < 2 || h < 2) return;

          const elapsed = (performance.now() - startTime) * 0.001;
          const { room: activeRoom, doorOpen: isDoorOpen, talking: isTalking } = stateRef.current;

          const viewKey = activeRoom === 'porch' && isDoorOpen ? 'porch_open' : activeRoom;
          const view = ROOM_VIEWS[viewKey] || ROOM_VIEWS.porch;

          currentMouse.x += (targetMouse.x - currentMouse.x) * 0.06;
          currentMouse.y += (targetMouse.y - currentMouse.y) * 0.06;

          // Smooth First-Person Camera Flight between rooms + subtle cartoon walking bounce
          const lerpSpeed = prefersReduced ? 0.35 : 0.06;
          curCam.lerp(view.cam, lerpSpeed);
          curLook.lerp(view.look, lerpSpeed);
          const travelDist = curCam.distanceTo(view.cam);
          const walkBob = prefersReduced || travelDist < 0.15 ? 0 : Math.abs(Math.sin(elapsed * 9)) * 0.12;

          camera.position.set(
            curCam.x + currentMouse.x * 0.25,
            curCam.y + walkBob + currentMouse.y * 0.14,
            curCam.z
          );
          camera.lookAt(
            curLook.x + currentMouse.x * 0.85,
            curLook.y + currentMouse.y * 0.45,
            curLook.z
          );

          // Smooth sky/room backdrop transition
          targetSky.setHex(view.sky);
          bgCol.lerp(targetSky, 0.07);

          // Animate Front Door swinging open
          const targetDoorRot = isDoorOpen ? -1.55 : 0;
          doorPivot.rotation.y += (targetDoorRot - doorPivot.rotation.y) * 0.09;

          // Animate Kitchen Fridge opening when in Kitchen
          const targetFridgeRot = activeRoom === 'kitchen' ? -1.45 : 0;
          fridgeDoorPivot.rotation.y += (targetFridgeRot - fridgeDoorPivot.rotation.y) * 0.08;

          // Move Oggy to the active room & animate his wave/bounce/blink
          oggy.position.lerp(view.oggyPos, 0.14);
          oggy.rotation.y += (view.oggyRotY - oggy.rotation.y) * 0.12;
          if (!prefersReduced) {
            const talkBounce = isTalking ? Math.abs(Math.sin(elapsed * 8.5)) * 0.08 : Math.sin(elapsed * 2.4) * 0.025;
            oggy.position.y = talkBounce;
            rightArmPivot.rotation.z = isDoorOpen ? Math.sin(elapsed * 6) * 0.28 : 0;
            oggyHead.rotation.y = Math.sin(elapsed * 1.4) * 0.12;
            tail.group.rotation.z = Math.sin(elapsed * 3.5) * 0.28;

            // Occasional cartoon eye blink
            const blinkCycle = elapsed % 3.8;
            eyesGroup.scale.y = blinkCycle > 3.66 ? 0.12 : 1;

            // Pulsing Doorbell halo
            const bellPulse = 1 + Math.sin(elapsed * 5.2) * 0.22;
            bellGlow.scale.setScalar(bellPulse);
            bellGlow.visible = !isDoorOpen;

            // Drifting exterior clouds
            for (let i = 0; i < clouds.length; i++) {
              clouds[i].mesh.position.x += clouds[i].speed * 0.015;
              if (clouds[i].mesh.position.x > 16) clouds[i].mesh.position.x = -16;
            }

            // Cheeky bouncing cockroaches in the Kitchen
            for (let i = 0; i < roaches.length; i++) {
              const rc = roaches[i];
              rc.mesh.position.y = rc.baseY + Math.abs(Math.sin(elapsed * 6.5 + rc.phase)) * 0.22;
              rc.mesh.rotation.y = Math.sin(elapsed * 3.2 + rc.phase) * 0.35;
            }

            // Gently vibrating red rotary telephone in Phone Corner
            if (activeRoom === 'phone') {
              handset.group.position.y = 0.28 + Math.abs(Math.sin(elapsed * 14)) * 0.04;
              handset.group.rotation.y = Math.sin(elapsed * 18) * 0.08;
            }
          }

          // Project 3D doorbell position to 2D screen coordinates for the pointer badge
          if (activeRoom === 'porch' && !isDoorOpen && callbacksRef.current.onDoorbellScreenPos) {
            bellGroup.getWorldPosition(bellWorld);
            projected.copy(bellWorld).project(camera);
            const sx = (projected.x * 0.5 + 0.5) * w;
            const sy = (-projected.y * 0.5 + 0.5) * h;
            callbacksRef.current.onDoorbellScreenPos({ x: sx, y: sy });
          }

          renderer.render(scene, camera);
        });
      } catch {
        // Fallback silently
      }
    };

    initRenderer();

    return () => {
      disposed = true;
      window.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('click', onClick);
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
      aria-label="Interactive 3D cartoon scene of Oggy's House"
      className="fixed inset-0 z-0"
    />
  );
}
