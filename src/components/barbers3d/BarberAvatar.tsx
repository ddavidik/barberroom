import { Component, Suspense, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { Group } from "three";
import { Box3, MathUtils, Vector3 } from "three";
import type { BarberAvatarConfig } from "~/components/BarberCard";

const SKIN = "#e0b08c";
const PANTS = "#23262b";
const HAIR_DARK = "#17181c";

// Darken a hex color by mixing toward black (cheap flat-shading contrast)
const shade = (hex: string, amount: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 0xff) * amount);
  const g = Math.round(((n >> 8) & 0xff) * amount);
  const b = Math.round((n & 0xff) * amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
};

/** Shared animation rig: idle bob, hover wobble + light-up, select settle-and-step */
const AnimatedGroup = ({
  color,
  active,
  selected,
  children,
}: {
  color: string;
  active: boolean;
  selected: boolean;
  children: ReactNode;
}) => {
  const group = useRef<Group>(null);
  const glow = useRef<any>(null);
  const selectProgress = useRef(0);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;

    // Select-move: settle, scale up and step toward the camera
    selectProgress.current = MathUtils.damp(selectProgress.current, selected ? 1 : 0, 8, delta);
    const p = selectProgress.current;

    // Hover/focus wobble loop vs gentle idle sway
    const targetTiltZ = active && !selected ? Math.sin(t * 9) * 0.1 : 0;
    g.rotation.z = MathUtils.damp(g.rotation.z, targetTiltZ + p * -0.06, 10, delta);
    g.rotation.y = MathUtils.damp(
      g.rotation.y,
      active ? Math.sin(t * 2.4) * 0.12 : Math.sin(t * 0.9) * 0.05,
      6,
      delta,
    );

    // Idle bob doubles in energy when lit up
    g.position.y = Math.sin(t * (active ? 3.2 : 1.6)) * (active ? 0.07 : 0.035) + p * 0.08;
    g.position.z = p * 0.7;
    const s = 1 + p * 0.16 - (active || selected ? 0 : 0.03);
    g.scale.setScalar(MathUtils.damp(g.scale.x, s, 10, delta));

    // Light-up: brand-colored point light surges on hover/focus
    if (glow.current) {
      glow.current.intensity = MathUtils.damp(
        glow.current.intensity,
        active || selected ? 14 : 0,
        10,
        delta,
      );
    }
  });

  return (
    <group ref={group}>
      {/* Brand light — the "light up" half of hover state */}
      <pointLight
        ref={glow}
        position={[0, 1.5, 1.1]}
        color={color}
        intensity={0}
        distance={4}
        decay={2}
      />
      {children}
    </group>
  );
};

type AvatarProps = {
  config: BarberAvatarConfig;
  active: boolean;
  selected: boolean;
};

/** Blocky low-poly street character built purely from primitives */
export const ProceduralAvatar = ({ config, active, selected }: AvatarProps) => {
  const color = config.color;

  return (
    <AnimatedGroup color={color} active={active} selected={selected}>
      {/* Legs */}
      <mesh position={[-0.15, 0.25, 0]}>
        <boxGeometry args={[0.22, 0.5, 0.24]} />
        <meshStandardMaterial color={PANTS} flatShading />
      </mesh>
      <mesh position={[0.15, 0.25, 0]}>
        <boxGeometry args={[0.22, 0.5, 0.24]} />
        <meshStandardMaterial color={PANTS} flatShading />
      </mesh>

      {/* Sneakers */}
      <mesh position={[-0.15, 0.04, 0.04]}>
        <boxGeometry args={[0.24, 0.09, 0.34]} />
        <meshStandardMaterial color="#dcd8ce" flatShading />
      </mesh>
      <mesh position={[0.15, 0.04, 0.04]}>
        <boxGeometry args={[0.24, 0.09, 0.34]} />
        <meshStandardMaterial color="#dcd8ce" flatShading />
      </mesh>

      {/* Torso — jacket in barber brand color */}
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[0.72, 0.78, 0.42]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      {/* Jacket zip stripe */}
      <mesh position={[0, 0.95, 0.215]}>
        <boxGeometry args={[0.06, 0.72, 0.02]} />
        <meshStandardMaterial color={shade(color, 0.45)} flatShading />
      </mesh>

      {/* Arms */}
      <mesh position={[-0.47, 0.98, 0]} rotation={[0, 0, 0.08]}>
        <boxGeometry args={[0.18, 0.62, 0.2]} />
        <meshStandardMaterial color={shade(color, 0.75)} flatShading />
      </mesh>
      <mesh position={[0.47, 0.98, 0]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[0.18, 0.62, 0.2]} />
        <meshStandardMaterial color={shade(color, 0.75)} flatShading />
      </mesh>
      {/* Hands */}
      <mesh position={[-0.49, 0.62, 0]}>
        <boxGeometry args={[0.17, 0.14, 0.19]} />
        <meshStandardMaterial color={SKIN} flatShading />
      </mesh>
      <mesh position={[0.49, 0.62, 0]}>
        <boxGeometry args={[0.17, 0.14, 0.19]} />
        <meshStandardMaterial color={SKIN} flatShading />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.64, 0]}>
        <boxGeometry args={[0.5, 0.52, 0.46]} />
        <meshStandardMaterial color={SKIN} flatShading />
      </mesh>

      {/* Eyes */}
      <mesh position={[-0.11, 1.68, 0.235]}>
        <boxGeometry args={[0.07, 0.09, 0.02]} />
        <meshStandardMaterial color="#111114" flatShading />
      </mesh>
      <mesh position={[0.11, 1.68, 0.235]}>
        <boxGeometry args={[0.07, 0.09, 0.02]} />
        <meshStandardMaterial color="#111114" flatShading />
      </mesh>

      {/* Hair / headwear per barber style */}
      {config.style === "fade" && (
        <>
          <mesh position={[0, 1.93, 0]}>
            <boxGeometry args={[0.53, 0.13, 0.49]} />
            <meshStandardMaterial color={HAIR_DARK} flatShading />
          </mesh>
          {/* Fade taper strip */}
          <mesh position={[0, 1.82, -0.225]}>
            <boxGeometry args={[0.51, 0.09, 0.03]} />
            <meshStandardMaterial color={HAIR_DARK} flatShading />
          </mesh>
        </>
      )}

      {config.style === "mullet" && (
        <>
          <mesh position={[0, 1.94, 0]}>
            <boxGeometry args={[0.53, 0.11, 0.49]} />
            <meshStandardMaterial color={shade(color, 0.55)} flatShading />
          </mesh>
          {/* Party at the back */}
          <mesh position={[0, 1.58, -0.29]}>
            <boxGeometry args={[0.46, 0.62, 0.14]} />
            <meshStandardMaterial color={shade(color, 0.55)} flatShading />
          </mesh>
          {/* Front fringe */}
          <mesh position={[0, 1.86, 0.21]}>
            <boxGeometry args={[0.5, 0.12, 0.1]} />
            <meshStandardMaterial color={shade(color, 0.55)} flatShading />
          </mesh>
        </>
      )}

      {config.style === "beanie" && (
        <>
          {/* Beanie */}
          <mesh position={[0, 1.96, 0]}>
            <boxGeometry args={[0.56, 0.22, 0.52]} />
            <meshStandardMaterial color="#262a31" flatShading />
          </mesh>
          <mesh position={[0, 1.87, 0]}>
            <boxGeometry args={[0.57, 0.06, 0.53]} />
            <meshStandardMaterial color={color} flatShading />
          </mesh>
          <mesh position={[0, 2.08, 0]}>
            <boxGeometry args={[0.3, 0.06, 0.28]} />
            <meshStandardMaterial color="#262a31" flatShading />
          </mesh>
          {/* Icy beard */}
          <mesh position={[0, 1.47, 0.2]}>
            <boxGeometry args={[0.42, 0.28, 0.12]} />
            <meshStandardMaterial color="#cfdde4" flatShading />
          </mesh>
        </>
      )}
    </AnimatedGroup>
  );
};

class ModelErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// Normalize any glTF to height ~2 units, feet at y=0, centered on x/z
const NormalizedModel = ({ url }: { url: string }) => {
  const gltf = useGLTF(url);
  const scene = useMemo(() => {
    const clone = gltf.scene.clone();
    const box = new Box3().setFromObject(clone);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    const s = 2 / (size.y || 1);
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    return clone;
  }, [gltf]);
  return <primitive object={scene} />;
};

/** glTF avatar with graceful fallback to the procedural primitive build */
export const ModelAvatar = ({
  url,
  config,
  active,
  selected,
}: {
  url: string;
  config: BarberAvatarConfig;
  active: boolean;
  selected: boolean;
}) => (
  <ModelErrorBoundary
    fallback={<ProceduralAvatar config={config} active={active} selected={selected} />}
  >
    <Suspense fallback={<ProceduralAvatar config={config} active={active} selected={selected} />}>
      <AnimatedGroup color={config.color} active={active} selected={selected}>
        <NormalizedModel url={url} />
      </AnimatedGroup>
    </Suspense>
  </ModelErrorBoundary>
);
