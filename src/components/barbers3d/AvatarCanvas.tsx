import { Canvas } from "@react-three/fiber";
import { ModelAvatar, ProceduralAvatar } from "~/components/barbers3d/BarberAvatar";
import type { BarberAvatarConfig } from "~/components/BarberCard";

type Props = {
  config: BarberAvatarConfig;
  /** Hover/focus — wobble + brand light-up */
  active: boolean;
  /** Rezervovat clicked — settle-and-step beat before the flow advances */
  selected: boolean;
};

/** Per-card avatar stage: transparent canvas, one character, shared light rig */
export const AvatarCanvas = ({ config, active, selected }: Props) => (
  <Canvas
    dpr={[1, 1.5]}
    camera={{ position: [0, 1.05, 4.4], fov: 38 }}
    gl={{ alpha: true, antialias: true }}
    className="bg-transparent"
    aria-hidden="true"
    // R3F pitches the default camera down toward the origin — level it out
    // so the whole character (feet y=0 .. head ~y=2.2) stays in frame
    onCreated={({ camera }) => {
      camera.rotation.set(0, 0, 0);
      camera.updateMatrixWorld();
    }}
  >
    <ambientLight intensity={1.4} />
    <directionalLight position={[2.5, 5, 3]} intensity={2} />
    <directionalLight position={[-3, 2.5, -2]} intensity={0.55} color="#fff700" />
    {config.modelUrl ? (
      <ModelAvatar url={config.modelUrl} config={config} active={active} selected={selected} />
    ) : (
      <ProceduralAvatar config={config} active={active} selected={selected} />
    )}
  </Canvas>
);
