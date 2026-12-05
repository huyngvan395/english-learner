import * as THREE from 'three';
import { SKIN_PALETTES, UserAvatarConfig } from '../../types/avatar3d';

export interface AvatarRigHandles {
  root: THREE.Group;
  characterGroup: THREE.Group;
  orbitGroup: THREE.Group;
  pedestalGroup: THREE.Group;
  pedestalSpinRing: THREE.Object3D | null;
  haloRing: THREE.Object3D | null;
  leftWing: THREE.Object3D | null;
  rightWing: THREE.Object3D | null;
  tail: THREE.Object3D | null;
  eyelids: THREE.Object3D[];
  astroFace?: {
    canvas: HTMLCanvasElement;
    texture: THREE.CanvasTexture;
    draw: (mood: 'happy' | 'blink' | 'celebrate') => void;
  };
  sparkles: {
    group: THREE.Group;
    items: { mesh: THREE.Mesh; dir: THREE.Vector3; speed: number }[];
  };
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const record = mat as unknown as Record<string, unknown>;
        for (const val of Object.values(record)) {
          if (val && typeof val === 'object' && 'isTexture' in val && typeof (val as THREE.Texture).dispose === 'function') {
            (val as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

function createAstroFaceDrawer(): {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  draw: (mood: 'happy' | 'blink' | 'celebrate') => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const draw = (mood: 'happy' | 'blink' | 'celebrate') => {
    if (!ctx) return;
    ctx.fillStyle = '#090D16';
    ctx.fillRect(0, 0, 256, 128);

    // Subtle scanline glow
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    for (let y = 0; y < 128; y += 8) {
      ctx.fillRect(0, y, 256, 2);
    }

    ctx.strokeStyle = '#38BDF8';
    ctx.fillStyle = '#38BDF8';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';

    if (mood === 'celebrate') {
      // Joyful ^ ^ eyes + wide smile
      ctx.beginPath();
      ctx.moveTo(54, 62);
      ctx.lineTo(78, 38);
      ctx.lineTo(102, 62);
      ctx.moveTo(154, 62);
      ctx.lineTo(178, 38);
      ctx.lineTo(202, 62);
      ctx.stroke();

      ctx.strokeStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(128, 76, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (mood === 'blink') {
      ctx.beginPath();
      ctx.moveTo(56, 56);
      ctx.lineTo(100, 56);
      ctx.moveTo(156, 56);
      ctx.lineTo(200, 56);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(128, 82, 16, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // Friendly glowing eyes + subtle smile
      ctx.beginPath();
      ctx.roundRect(62, 34, 34, 42, 14);
      ctx.roundRect(160, 34, 34, 42, 14);
      ctx.fill();

      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(73, 46, 6, 0, Math.PI * 2);
      ctx.arc(171, 46, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(128, 78, 18, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    texture.needsUpdate = true;
  };

  draw('happy');
  return { canvas, texture, draw };
}

export function buildProceduralAvatar(config: UserAvatarConfig): AvatarRigHandles {
  const palette = SKIN_PALETTES[config.skin] || SKIN_PALETTES.skin_cobalt;
  const isPlatinum = config.skin === 'skin_platinum';

  const primaryMat = new THREE.MeshStandardMaterial({
    color: palette.primary,
    roughness: isPlatinum ? 0.24 : 0.42,
    metalness: isPlatinum ? 0.65 : 0.12,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: palette.secondary,
    roughness: isPlatinum ? 0.28 : 0.5,
    metalness: isPlatinum ? 0.55 : 0.14,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    roughness: 0.3,
    metalness: 0.25,
    emissive: palette.emissive,
    emissiveIntensity: 0.22,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: palette.belly,
    roughness: 0.6,
    metalness: 0.04,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.25,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#F59E0B',
    roughness: 0.25,
    metalness: 0.78,
    emissive: '#B45309',
    emissiveIntensity: 0.14,
  });

  const root = new THREE.Group();
  const pedestalGroup = new THREE.Group();
  const characterGroup = new THREE.Group();
  const orbitGroup = new THREE.Group();
  root.add(pedestalGroup, characterGroup, orbitGroup);

  let pedestalSpinRing: THREE.Object3D | null = null;
  let haloRing: THREE.Object3D | null = null;
  let leftWing: THREE.Object3D | null = null;
  let rightWing: THREE.Object3D | null = null;
  let tail: THREE.Object3D | null = null;
  const eyelids: THREE.Object3D[] = [];
  let astroFace: AvatarRigHandles['astroFace'];

  // =========================================================================
  // 1. PEDESTAL (Slot 4)
  // =========================================================================
  pedestalGroup.position.y = -1.02;
  if (config.pedestal === 'pedestal_crystal') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.18, 0.28, 6),
      new THREE.MeshStandardMaterial({
        color: '#0EA5E9',
        roughness: 0.18,
        metalness: 0.35,
        emissive: '#0369A1',
        emissiveIntensity: 0.35,
        flatShading: true,
      })
    );
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.04, 10, 6),
      new THREE.MeshStandardMaterial({
        color: '#BAE6FD',
        roughness: 0.15,
        metalness: 0.5,
        emissive: '#38BDF8',
        emissiveIntensity: 0.45,
      })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.14;
    pedestalGroup.add(base, rim);
  } else if (config.pedestal === 'pedestal_cloud') {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#F1F5F9',
      roughness: 0.78,
      metalness: 0.02,
    });
    const puffOffsets: [number, number, number, number][] = [
      [0, 0.02, 0, 0.72],
      [-0.62, -0.02, 0.2, 0.48],
      [0.64, -0.02, 0.15, 0.46],
      [-0.3, -0.04, -0.52, 0.46],
      [0.35, -0.04, -0.48, 0.44],
      [0.02, -0.04, 0.56, 0.45],
    ];
    for (const [x, y, z, r] of puffOffsets) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), cloudMat);
      puff.scale.set(1.15, 0.45, 1.15);
      puff.position.set(x, y, z);
      pedestalGroup.add(puff);
    }
  } else if (config.pedestal === 'pedestal_rune') {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35, metalness: 0.5 })
    );
    const ringOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.032, 12, 48),
      new THREE.MeshStandardMaterial({
        color: '#60A5FA',
        emissive: '#2563EB',
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = 0.08;

    const ringInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.022, 10, 6),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0EA5E9',
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.y = 0.11;

    const spinContainer = new THREE.Group();
    spinContainer.add(ringOuter, ringInner);
    pedestalSpinRing = spinContainer;
    pedestalGroup.add(disc, spinContainer);
  } else {
    // pedestal_wood (default)
    const woodBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.04, 1.14, 0.26, 28),
      new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.72, metalness: 0.06 })
    );
    const topCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 0.96, 0.05, 28),
      new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.6, metalness: 0.08 })
    );
    topCap.position.y = 0.14;
    const brassTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.026, 10, 32),
      goldMat
    );
    brassTrim.rotation.x = Math.PI / 2;
    brassTrim.position.y = 0.12;
    pedestalGroup.add(woodBase, topCap, brassTrim);
  }

  // =========================================================================
  // 2. BASE CHARACTER (3 Stylized Procedural Models)
  // =========================================================================
  let headTopY = 0.95;
  let eyeY = 0.44;
  let eyeZ = 0.62;
  let headRadius = 0.62;

  if (config.character === 'crystal_fox') {
    // --- CRYSTAL FOX ---
    headTopY = 0.98;
    eyeY = 0.45;
    eyeZ = 0.56;
    headRadius = 0.56;

    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.64, 1), primaryMat);
    body.scale.set(0.92, 1.06, 0.88);
    body.position.y = -0.22;

    const chest = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), bellyMat);
    chest.scale.set(0.88, 1.0, 0.68);
    chest.position.set(0, -0.24, 0.34);

    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 1), primaryMat);
    head.scale.set(1.08, 0.94, 0.98);
    head.position.set(0, 0.44, 0.05);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 6), bellyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.32, 0.62);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), darkMat);
    nose.position.set(0, 0.35, 0.82);

    // Perked Twin Ears
    const earGeo = new THREE.ConeGeometry(0.2, 0.54, 5);
    const innerEarGeo = new THREE.ConeGeometry(0.11, 0.34, 5);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, secondaryMat);
      ear.position.set(side * 0.34, 0.96, -0.02);
      ear.rotation.z = -side * 0.24;
      const inner = new THREE.Mesh(innerEarGeo, accentMat);
      inner.position.set(side * 0.34, 0.94, 0.06);
      inner.rotation.z = -side * 0.24;
      characterGroup.add(ear, inner);
    }

    // Eyes + Eyelids
    const eyeGeo = new THREE.SphereGeometry(0.095, 14, 12);
    const glintGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.1 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, darkMat);
      eye.position.set(side * 0.22, 0.46, 0.52);
      const glint = new THREE.Mesh(glintGeo, whiteMat);
      glint.position.set(side * 0.2 + 0.03, 0.49, 0.6);

      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 8), primaryMat);
      lid.position.set(side * 0.22, 0.48, 0.52);
      lid.scale.set(1.05, 0.05, 1.05);
      eyelids.push(lid);
      characterGroup.add(eye, glint, lid);
    }

    // Fluffy Crystal Tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.58, -0.45);
    const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 6), primaryMat);
    tailMain.rotation.x = -Math.PI * 0.62;
    tailMain.position.set(0, 0.2, -0.35);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 6), bellyMat);
    tailTip.rotation.x = -Math.PI * 0.62;
    tailTip.position.set(0, 0.35, -0.74);
    tailPivot.add(tailMain, tailTip);
    tail = tailPivot;

    // Paws
    for (const side of [-1, 1]) {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), secondaryMat);
      paw.scale.set(0.95, 0.65, 1.25);
      paw.position.set(side * 0.26, -0.82, 0.16);
      characterGroup.add(paw);
    }

    characterGroup.add(body, chest, head, snout, nose, tailPivot);
  } else if (config.character === 'astro_bot') {
    // --- ASTRO BOT (PHI HÀNH GIA TRI THỨC) ---
    headTopY = 1.02;
    eyeY = 0.46;
    eyeZ = 0.58;
    headRadius = 0.58;

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.36, 12, 20), primaryMat);
    torso.position.y = -0.24;

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.16), bellyMat);
    chestPlate.position.set(0, -0.18, 0.42);
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), accentMat);
    coreGem.position.set(0, -0.18, 0.52);

    // Helmet Head
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 18), bellyMat);
    helmet.scale.set(1.06, 0.94, 0.96);
    helmet.position.set(0, 0.48, 0);

    // Dynamic Visor Screen
    astroFace = createAstroFaceDrawer();
    const visorGeo = new THREE.PlaneGeometry(0.74, 0.38);
    const visorMat = new THREE.MeshBasicMaterial({ map: astroFace.texture });
    const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.44, 0.16), darkMat);
    visorFrame.position.set(0, 0.46, 0.47);
    const visorScreen = new THREE.Mesh(visorGeo, visorMat);
    visorScreen.position.set(0, 0.46, 0.56);

    // Antenna
    const antennaStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.24, 10), secondaryMat);
    antennaStem.position.set(0, 1.06, -0.08);
    const antennaOrb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), accentMat);
    antennaOrb.position.set(0, 1.2, -0.08);

    // Articulated Floating Arms (animated like wings on celebrate)
    const armGeo = new THREE.CapsuleGeometry(0.13, 0.32, 8, 14);
    const lArmPivot = new THREE.Group();
    lArmPivot.position.set(-0.62, -0.12, 0.04);
    const lArm = new THREE.Mesh(armGeo, secondaryMat);
    lArm.position.y = -0.14;
    lArm.rotation.z = 0.22;
    lArmPivot.add(lArm);
    leftWing = lArmPivot;

    const rArmPivot = new THREE.Group();
    rArmPivot.position.set(0.62, -0.12, 0.04);
    const rArm = new THREE.Mesh(armGeo, secondaryMat);
    rArm.position.y = -0.14;
    rArm.rotation.z = -0.22;
    rArmPivot.add(rArm);
    rightWing = rArmPivot;

    // Hover thruster ring beneath bot
    const thruster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.18, 0.16, 18),
      secondaryMat
    );
    thruster.position.y = -0.76;
    const thrusterGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 18),
      accentMat
    );
    thrusterGlow.rotation.x = Math.PI / 2;
    thrusterGlow.position.y = -0.845;

    characterGroup.add(
      torso,
      chestPlate,
      coreGem,
      helmet,
      visorFrame,
      visorScreen,
      antennaStem,
      antennaOrb,
      lArmPivot,
      rArmPivot,
      thruster,
      thrusterGlow
    );
  } else {
    // --- SCHOLAR OWL (CÚ HỌC GIẢ — DEFAULT FREE) ---
    headTopY = 0.96;
    eyeY = 0.42;
    eyeZ = 0.59;
    headRadius = 0.62;

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 20), primaryMat);
    body.scale.set(1.0, 1.15, 0.92);
    body.position.y = -0.02;

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), bellyMat);
    belly.scale.set(0.92, 0.95, 0.56);
    belly.position.set(0, -0.16, 0.42);

    // Facial discs + expressive big owl eyes
    const discMat = new THREE.MeshStandardMaterial({ color: palette.belly, roughness: 0.55 });
    const irisMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.1 });

    for (const side of [-1, 1]) {
      const disc = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), discMat);
      disc.scale.set(1, 1, 0.45);
      disc.position.set(side * 0.24, 0.42, 0.55);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), irisMat);
      iris.scale.set(1, 1, 0.55);
      iris.position.set(side * 0.24, 0.42, 0.63);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), darkMat);
      pupil.scale.set(1, 1, 0.6);
      pupil.position.set(side * 0.24, 0.42, 0.68);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), whiteMat);
      glint.position.set(side * 0.24 + 0.04, 0.46, 0.74);

      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), primaryMat);
      lid.position.set(side * 0.24, 0.44, 0.65);
      lid.scale.set(1.05, 0.04, 0.7);
      eyelids.push(lid);

      // Cute ear tufts
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), secondaryMat);
      tuft.position.set(side * 0.42, 0.84, 0.08);
      tuft.rotation.z = -side * 0.42;

      characterGroup.add(disc, iris, pupil, glint, lid, tuft);
    }

    // Beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), goldMat);
    beak.rotation.x = Math.PI * 0.65;
    beak.rotation.y = Math.PI / 4;
    beak.position.set(0, 0.28, 0.71);

    // Flapping Wings
    const wingGeo = new THREE.SphereGeometry(0.38, 16, 12);
    const lWingPivot = new THREE.Group();
    lWingPivot.position.set(-0.66, -0.02, 0.02);
    const lWingMesh = new THREE.Mesh(wingGeo, secondaryMat);
    lWingMesh.scale.set(0.42, 1.15, 0.75);
    lWingMesh.position.set(-0.08, -0.14, 0);
    lWingMesh.rotation.z = 0.22;
    lWingPivot.add(lWingMesh);
    leftWing = lWingPivot;

    const rWingPivot = new THREE.Group();
    rWingPivot.position.set(0.66, -0.02, 0.02);
    const rWingMesh = new THREE.Mesh(wingGeo, secondaryMat);
    rWingMesh.scale.set(0.42, 1.15, 0.75);
    rWingMesh.position.set(0.08, -0.14, 0);
    rWingMesh.rotation.z = -0.22;
    rWingPivot.add(rWingMesh);
    rightWing = rWingPivot;

    // Feet
    for (const side of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), goldMat);
      foot.scale.set(1.1, 0.55, 1.35);
      foot.position.set(side * 0.26, -0.82, 0.14);
      characterGroup.add(foot);
    }

    characterGroup.add(body, belly, beak, lWingPivot, rWingPivot);
  }

  // =========================================================================
  // 3. SLOT 1: HAT (ĐỘI ĐẦU)
  // =========================================================================
  if (config.hat === 'hat_grad_cap') {
    const capGroup = new THREE.Group();
    capGroup.position.set(0, headTopY - 0.06, 0.02);
    const capMat = new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.45, metalness: 0.15 });
    const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.2, 20), capMat);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 1.12), capMat);
    board.position.y = 0.12;
    board.rotation.y = Math.PI / 4;
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), goldMat);
    button.position.y = 0.16;
    const tasselCord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), goldMat);
    tasselCord.position.set(0.42, -0.05, 0.22);
    tasselCord.rotation.z = -0.35;
    const tasselTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), goldMat);
    tasselTip.position.set(0.51, -0.28, 0.22);
    capGroup.add(skull, board, button, tasselCord, tasselTip);
    characterGroup.add(capGroup);
  } else if (config.hat === 'hat_royal_crown') {
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, headTopY - 0.05, 0.02);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.22, 18), goldMat);
    crownGroup.add(band);
    const gemMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#2563EB',
      emissiveIntensity: 0.6,
      roughness: 0.15,
    });
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), goldMat);
      spike.position.set(Math.cos(a) * 0.37, 0.2, Math.sin(a) * 0.37);
      crownGroup.add(spike);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), gemMat);
      gem.position.set(Math.cos(a) * 0.41, 0.02, Math.sin(a) * 0.41);
      crownGroup.add(gem);
    }
    characterGroup.add(crownGroup);
  } else if (config.hat === 'hat_headphones') {
    const hpGroup = new THREE.Group();
    hpGroup.position.set(0, eyeY + 0.04, 0.02);
    const bandMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.3, metalness: 0.55 });
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(headRadius + 0.08, 0.055, 12, 28, Math.PI),
      bandMat
    );
    arch.position.y = 0.04;
    hpGroup.add(arch);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 18), bandMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * (headRadius + 0.08), 0.02, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 20), accentMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(side * (headRadius + 0.155), 0.02, 0);
      hpGroup.add(cup, ring);
    }
    characterGroup.add(hpGroup);
  } else if (config.hat === 'hat_wizard') {
    const wizGroup = new THREE.Group();
    wizGroup.position.set(0, headTopY - 0.08, 0.02);
    const wizMat = new THREE.MeshStandardMaterial({ color: '#312E81', roughness: 0.55, metalness: 0.15 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.06, 24), wizMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.98, 18), wizMat);
    cone.position.set(-0.04, 0.5, -0.03);
    cone.rotation.z = 0.12;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 10, 24), goldMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.06;
    wizGroup.add(brim, cone, strap);
    characterGroup.add(wizGroup);
  } else if (config.hat === 'hat_halo') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.045, 12, 36),
      new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: '#F59E0B',
        emissiveIntensity: 0.85,
        roughness: 0.18,
      })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, headTopY + 0.3, 0);
    haloRing = halo;
    characterGroup.add(halo);
  }

  // =========================================================================
  // 4. SLOT 2: GLASSES (KÍNH & MẶT)
  // =========================================================================
  if (config.glasses === 'glasses_round') {
    const gGroup = new THREE.Group();
    gGroup.position.set(0, eyeY, eyeZ + 0.12);
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.25, metalness: 0.8 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.26,
      roughness: 0.08,
    });
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 10, 24), frameMat);
      rim.position.x = side * 0.23;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), lensMat);
      lens.position.x = side * 0.23;
      gGroup.add(rim, lens);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), frameMat);
    bridge.rotation.z = Math.PI / 2;
    gGroup.add(bridge);
    characterGroup.add(gGroup);
  } else if (config.glasses === 'glasses_monocle') {
    const mGroup = new THREE.Group();
    mGroup.position.set(0.23, eyeY, eyeZ + 0.13);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.026, 10, 24), goldMat);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 20),
      new THREE.MeshStandardMaterial({ color: '#FEF08A', transparent: true, opacity: 0.24, roughness: 0.08 })
    );
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), goldMat);
    chain.position.set(0.18, -0.22, -0.02);
    chain.rotation.z = 0.22;
    mGroup.add(rim, lens, chain);
    characterGroup.add(mGroup);
  } else if (config.glasses === 'glasses_cyber') {
    const cGroup = new THREE.Group();
    cGroup.position.set(0, eyeY, eyeZ + 0.13);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.22, 0.08),
      new THREE.MeshStandardMaterial({
        color: '#06B6D4',
        emissive: '#0891B2',
        emissiveIntensity: 0.72,
        roughness: 0.15,
        metalness: 0.65,
      })
    );
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.04, 0.1),
      new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.3, metalness: 0.7 })
    );
    trim.position.y = 0.11;
    cGroup.add(visor, trim);
    characterGroup.add(cGroup);
  }

  // =========================================================================
  // 5. SLOT 3: COMPANION ORBIT (VỆ TINH BAY QUANH)
  // =========================================================================
  if (config.companion_orbit === 'orbit_book') {
    const book = new THREE.Group();
    book.position.set(1.22, 0.32, 0);
    const coverMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.4, metalness: 0.2 });
    const pageMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.7 });
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.1), coverMat);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.07), pageMat);
    pages.position.x = 0.03;
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
    emblem.position.set(0, 0, 0.06);
    book.add(cover, pages, emblem);
    book.rotation.z = -0.18;
    orbitGroup.add(book);
  } else if (config.companion_orbit === 'orbit_planet') {
    const planet = new THREE.Group();
    planet.position.set(1.24, 0.36, 0);
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 18, 14),
      new THREE.MeshStandardMaterial({
        color: '#0EA5E9',
        emissive: '#0369A1',
        emissiveIntensity: 0.35,
        roughness: 0.32,
      })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.035, 10, 28),
      new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.3, metalness: 0.4 })
    );
    ring.rotation.x = Math.PI * 0.38;
    ring.rotation.y = 0.3;
    planet.add(sphere, ring);
    orbitGroup.add(planet);
  } else if (config.companion_orbit === 'orbit_star') {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: '#67E8F9',
        emissive: '#2563EB',
        emissiveIntensity: 0.65,
        roughness: 0.12,
        metalness: 0.4,
        flatShading: true,
      })
    );
    gem.position.set(1.22, 0.4, 0);
    orbitGroup.add(gem);
  } else if (config.companion_orbit === 'orbit_trophy') {
    const trophy = new THREE.Group();
    trophy.position.set(1.24, 0.36, 0);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.09, 0.28, 16), goldMat);
    cup.position.y = 0.14;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.14, 12), goldMat);
    stem.position.y = -0.05;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.15, 0.08, 16),
      darkMat
    );
    base.position.y = -0.14;
    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 8, 16), goldMat);
      handle.position.set(side * 0.18, 0.16, 0);
      trophy.add(handle);
    }
    trophy.add(cup, stem, base);
    orbitGroup.add(trophy);
  }

  // =========================================================================
  // 6. CELEBRATION SPARKLES (14 Lightweight Octahedrons)
  // =========================================================================
  const sparkleGroup = new THREE.Group();
  sparkleGroup.visible = false;
  const sparkleGeo = new THREE.OctahedronGeometry(0.065, 0);
  const sparkleMatA = new THREE.MeshStandardMaterial({
    color: '#FBBF24',
    emissive: '#F59E0B',
    emissiveIntensity: 0.9,
  });
  const sparkleMatB = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#2563EB',
    emissiveIntensity: 0.9,
  });
  const sparkleItems: { mesh: THREE.Mesh; dir: THREE.Vector3; speed: number }[] = [];
  for (let i = 0; i < 14; i += 1) {
    const mesh = new THREE.Mesh(sparkleGeo, i % 2 === 0 ? sparkleMatA : sparkleMatB);
    const theta = (i / 14) * Math.PI * 2;
    const dir = new THREE.Vector3(
      Math.cos(theta) * (0.7 + (i % 3) * 0.2),
      0.65 + (i % 4) * 0.28,
      Math.sin(theta) * (0.7 + ((i + 1) % 3) * 0.2)
    ).normalize();
    sparkleGroup.add(mesh);
    sparkleItems.push({ mesh, dir, speed: 1.45 + (i % 3) * 0.35 });
  }
  root.add(sparkleGroup);

  return {
    root,
    characterGroup,
    orbitGroup,
    pedestalGroup,
    pedestalSpinRing,
    haloRing,
    leftWing,
    rightWing,
    tail,
    eyelids,
    astroFace,
    sparkles: { group: sparkleGroup, items: sparkleItems },
  };
}
