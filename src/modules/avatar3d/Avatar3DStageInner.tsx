import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCw, Sparkles } from 'lucide-react';
import {
  getCosmeticById,
  SKIN_PALETTES,
  UserAvatarConfig,
} from '../../types/avatar3d';
import { useTheme } from '../../context/ThemeContext';
import {
  AvatarRigHandles,
  buildProceduralAvatar,
  disposeObject3D,
} from './buildProceduralAvatar';

export interface Avatar3DStageProps {
  config: UserAvatarConfig;
  heightClass?: string;
  interactive?: boolean;
  celebrateTrigger?: number;
  autoCelebrateOnMount?: boolean;
  compact?: boolean;
  label?: string;
}

const Avatar2DFallback: React.FC<{ config: UserAvatarConfig; heightClass: string }> = ({
  config,
  heightClass,
}) => {
  const palette = SKIN_PALETTES[config.skin] || SKIN_PALETTES.skin_cobalt;
  const charMeta = getCosmeticById(config.character);
  return (
    <div
      data-avatar-2d-fallback="true"
      className={`relative w-full ${heightClass} flex flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--g-alt)] p-4 text-center`}
    >
      <div
        className="flex h-20 w-20 items-center justify-center rounded-full border-2 shadow-sm"
        style={{
          backgroundColor: palette.primary,
          borderColor: palette.accent,
        }}
      >
        <Sparkles className="h-8 w-8 text-white" />
      </div>
      <p className="text-xs font-bold text-[var(--ink)]">{charMeta?.name || 'Nhân vật 3D'}</p>
      <p className="text-[11px] text-[var(--ink-muted)]">
        Chế độ hiển thị 2D nhẹ (thiết bị đang tắt WebGL)
      </p>
    </div>
  );
};

const Avatar3DStageInner: React.FC<Avatar3DStageProps> = ({
  config,
  heightClass = 'h-72 sm:h-80',
  interactive = true,
  celebrateTrigger = 0,
  autoCelebrateOnMount = false,
  compact = false,
  label,
}) => {
  const { isDark, motionPreference } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<AvatarRigHandles | null>(null);

  const yawRef = useRef<number>(0.22);
  const targetYawRef = useRef<number>(0.22);
  const draggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragMovedRef = useRef(false);
  const celebrateTimeRef = useRef<number>(autoCelebrateOnMount ? 1.35 : 0);
  const didInitRigRef = useRef<boolean>(false);
  const visibleRef = useRef<boolean>(true);
  const reducedMotionRef = useRef<boolean>(motionPreference === 'reduced');

  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    reducedMotionRef.current = motionPreference === 'reduced';
  }, [motionPreference]);

  // Trigger celebrate animation whenever parent bumps celebrateTrigger
  useEffect(() => {
    if (celebrateTrigger > 0) {
      celebrateTimeRef.current = 1.4;
    }
  }, [celebrateTrigger]);

  // Initialize WebGLRenderer + 3-point studio lighting + IntersectionObserver + ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const width = Math.max(120, container.clientWidth);
    const height = Math.max(120, container.clientHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('data-avatar-3d-canvas', 'true');
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.45, compact ? 5.25 : 5.05);
    camera.lookAt(0, 0.08, 0);

    // 3-Point Studio Lighting (calm, balanced for both Light & Dark Mode)
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.95);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
    keyLight.position.set(3.2, 5.2, 4.2);
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.72);
    fillLight.position.set(-4.0, 2.0, 3.0);
    const rimLight = new THREE.DirectionalLight(0xfde68a, 0.65);
    rimLight.position.set(0.5, 3.5, -4.5);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    // Build initial rig
    const rig = buildProceduralAvatar(config);
    scene.add(rig.root);
    rigRef.current = rig;

    // Timer & Animation Loop
    let lastTime = performance.now();
    let elapsed = 0;
    let blinkCooldown = 2.6;
    let blinkTimer = 0;

    const renderFrame = (now: number) => {
      if (!visibleRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const curRig = rigRef.current;
      if (!curRig) return;

      // Smooth yaw interpolation (gentle front-facing idle sway unless user drags 360°)
      const idleOffset = !reducedMotionRef.current && !draggingRef.current
        ? Math.sin(elapsed * 0.65) * 0.28
        : 0;
      yawRef.current += (targetYawRef.current - yawRef.current) * Math.min(1, dt * 10);

      if (!reducedMotionRef.current) {
        elapsed += dt;
        curRig.characterGroup.position.y = Math.sin(elapsed * 2.1) * 0.045;
        curRig.orbitGroup.rotation.y = elapsed * 1.05;
        curRig.orbitGroup.position.y = Math.sin(elapsed * 2.4) * 0.08;

        if (curRig.pedestalSpinRing) {
          curRig.pedestalSpinRing.rotation.y = -elapsed * 0.75;
        }
        if (curRig.haloRing) {
          curRig.haloRing.position.y += Math.sin(elapsed * 3.0) * 0.0006;
        }
        if (curRig.tail) {
          curRig.tail.rotation.y = Math.sin(elapsed * 3.2) * 0.24;
        }

        // Natural blinking every ~3.2s
        blinkCooldown -= dt;
        if (blinkCooldown <= 0) {
          blinkTimer = 0.14;
          blinkCooldown = 2.8 + Math.random() * 2.2;
          if (curRig.astroFace && celebrateTimeRef.current <= 0) {
            curRig.astroFace.draw('blink');
          }
        }
        if (blinkTimer > 0) {
          blinkTimer -= dt;
          for (const lid of curRig.eyelids) {
            lid.scale.y = 1.05;
          }
          if (blinkTimer <= 0) {
            for (const lid of curRig.eyelids) {
              lid.scale.y = 0.04;
            }
            if (curRig.astroFace && celebrateTimeRef.current <= 0) {
              curRig.astroFace.draw('happy');
            }
          }
        }

        // Celebration Jump + Spin + Wing Flap + Sparkle Burst
        if (celebrateTimeRef.current > 0) {
          const prevC = celebrateTimeRef.current;
          celebrateTimeRef.current = Math.max(0, celebrateTimeRef.current - dt);
          const t = 1 - celebrateTimeRef.current / 1.4; // 0 -> 1

          if (curRig.astroFace && prevC >= 1.32) {
            curRig.astroFace.draw('celebrate');
          }

          curRig.characterGroup.position.y = Math.sin(t * Math.PI * 2) * 0.24 + Math.max(0, Math.sin(t * Math.PI) * 0.22);
          curRig.characterGroup.rotation.y = t * Math.PI * 2;
          if (curRig.leftWing && curRig.rightWing) {
            const flap = Math.sin(t * Math.PI * 6) * 0.45;
            curRig.leftWing.rotation.z = flap;
            curRig.rightWing.rotation.z = -flap;
          }

          curRig.sparkles.group.visible = true;
          for (const s of curRig.sparkles.items) {
            const dist = t * s.speed * 1.15;
            s.mesh.position.copy(s.dir).multiplyScalar(dist);
            s.mesh.rotation.y = elapsed * 5;
            const sc = Math.max(0.01, Math.sin(t * Math.PI) * 1.1);
            s.mesh.scale.setScalar(sc);
          }

          if (celebrateTimeRef.current <= 0) {
            curRig.characterGroup.rotation.y = 0;
            if (curRig.leftWing && curRig.rightWing) {
              curRig.leftWing.rotation.z = 0;
              curRig.rightWing.rotation.z = 0;
            }
            curRig.sparkles.group.visible = false;
            if (curRig.astroFace) curRig.astroFace.draw('happy');
          }
        }
      }

      curRig.root.rotation.y = yawRef.current + idleOffset;
      renderer.render(scene, camera);
    };

    const startLoop = () => {
      lastTime = performance.now();
      renderer.setAnimationLoop(renderFrame);
    };

    const stopLoop = () => {
      renderer.setAnimationLoop(null);
    };

    startLoop();

    // Pause automatically when off-screen (Performance Mandate)
    const io = new IntersectionObserver(
      (entries) => {
        const isInView = entries.some((e) => e.isIntersecting);
        visibleRef.current = isInView;
        if (isInView) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    // Responsive sizing
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, Math.floor(entry.contentRect.width));
        const h = Math.max(120, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    ro.observe(container);

    return () => {
      io.disconnect();
      ro.disconnect();
      stopLoop();
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        disposeObject3D(rigRef.current.root);
        rigRef.current = null;
      }
      renderer.dispose();
      renderer.forceContextLoss();
      rendererRef.current = null;
      sceneRef.current = null;
      container.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  // Rebuild character/equipment live whenever config changes without recreating WebGL context
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (!didInitRigRef.current) {
      didInitRigRef.current = true;
      return;
    }
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      disposeObject3D(rigRef.current.root);
    }
    const nextRig = buildProceduralAvatar(config);
    nextRig.root.rotation.y = yawRef.current;
    scene.add(nextRig.root);
    rigRef.current = nextRig;
    celebrateTimeRef.current = 1.25;
  }, [
    config.character,
    config.hat,
    config.glasses,
    config.companion_orbit,
    config.pedestal,
    config.skin,
  ]);

  if (webglFailed) {
    return <Avatar2DFallback config={config} heightClass={heightClass} />;
  }

  const stageBgClass = isDark
    ? 'bg-[#0C0F16] border-zinc-800'
    : 'bg-gradient-to-b from-slate-50 via-white to-slate-100/90 border-zinc-200';

  return (
    <div
      data-avatar-3d-stage="true"
      className={`relative w-full ${heightClass} overflow-hidden rounded-2xl border select-none ${stageBgClass}`}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        if (!interactive) return;
        draggingRef.current = true;
        dragStartXRef.current = e.clientX;
        dragMovedRef.current = false;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!interactive || !draggingRef.current) return;
        const dx = e.clientX - dragStartXRef.current;
        if (Math.abs(dx) > 4) dragMovedRef.current = true;
        dragStartXRef.current = e.clientX;
        targetYawRef.current += dx * 0.012;
      }}
      onPointerUp={(e) => {
        if (!interactive) return;
        if (draggingRef.current && !dragMovedRef.current) {
          // Click/tap on character -> joyful celebration!
          celebrateTimeRef.current = 1.4;
        }
        draggingRef.current = false;
        try {
          (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
      }}
    >
      {/* WebGL Canvas Container */}
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Subtle Label & 360° Hint */}
      {label && (
        <div className="pointer-events-none absolute left-3 top-3">
          <span className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--g-surface)]/85 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
            {label}
          </span>
        </div>
      )}

      {interactive && !compact && (
        <div className="pointer-events-none absolute right-3 bottom-3 flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--g-surface)]/80 backdrop-blur-sm px-2.5 py-1 text-[10px] font-medium text-[var(--ink-muted)]">
          <RotateCw className="h-3 w-3" />
          <span>Kéo xoay 360° · Bấm để ăn mừng</span>
        </div>
      )}
    </div>
  );
};

export default Avatar3DStageInner;
