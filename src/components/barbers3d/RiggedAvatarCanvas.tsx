import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { LoopOnce, MathUtils, OrthographicCamera } from "three";
import type { DirectionalLight } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

type Props = {
  modelUrl: string;
  active: boolean;
  selected: boolean;
  onReady: () => void;
  onSelectComplete: () => void;
  onError: () => void;
};

const Character = ({ modelUrl, active, selected, onReady, onSelectComplete }: Props) => {
  const gltf = useGLTF(modelUrl);
  // Skeletons must be cloned with their bones, not Object3D.clone().
  const scene = useMemo(() => clone(gltf.scene), [gltf.scene]);
  const { actions, mixer } = useAnimations(gltf.animations, scene);
  const key = useRef<DirectionalLight>(null);
  const yellowRim = useRef<DirectionalLight>(null);
  const redRim = useRef<DirectionalLight>(null);
  const ready = useRef(false);
  const { camera, size } = useThree();

  useLayoutEffect(() => {
    if (camera instanceof OrthographicCamera) {
      camera.zoom = size.height / 1.65;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.height]);

  useEffect(() => {
    const idle = actions.Idle;
    const select = actions.Select;
    if (!idle || !select) throw new Error("Character requires Idle and Select animation clips");
    const action = selected ? select : idle;
    action.reset();
    if (selected) {
      idle.fadeOut(0.12);
      select.setLoop(LoopOnce, 1);
      select.clampWhenFinished = true;
    } else {
      select.stop();
    }
    action.fadeIn(0.12).play();
    const finished = (event: { action: typeof action }) => {
      if (selected && event.action === select) onSelectComplete();
    };
    mixer.addEventListener("finished", finished);
    return () => {
      mixer.removeEventListener("finished", finished);
    };
  }, [actions, mixer, selected, onSelectComplete]);

  useFrame((_, delta) => {
    if (key.current) {
      key.current.intensity = MathUtils.damp(
        key.current.intensity,
        active || selected ? 3.3 : 0.25,
        5,
        delta,
      );
    }
    if (yellowRim.current) {
      yellowRim.current.intensity = MathUtils.damp(
        yellowRim.current.intensity,
        active ? 2.2 : 0.2,
        5,
        delta,
      );
    }
    if (redRim.current) {
      redRim.current.intensity = MathUtils.damp(
        redRim.current.intensity,
        active ? 1.3 : 0.1,
        5,
        delta,
      );
    }
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
  });

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight ref={key} position={[-2, 4, 4]} intensity={0.25} color="#fff1d6" />
      <directionalLight position={[2, 2, 3]} intensity={0.8} color="#dce7ff" />
      <directionalLight ref={yellowRim} position={[-2, 2, -1]} intensity={0.2} color="#fff700" />
      <directionalLight ref={redRim} position={[2, 1.5, -1]} intensity={0.1} color="#ff2200" />
      <primitive object={scene} dispose={null} />
    </>
  );
};

export const RiggedAvatarCanvas = (props: Props) => (
  <Canvas
    orthographic
    camera={{ position: [0, 1.31, 5], zoom: 130, near: 0.1, far: 20 }}
    dpr={[1, 1.5]}
    frameloop={props.active || props.selected ? "always" : "demand"}
    gl={{ alpha: true, antialias: true }}
    aria-hidden="true"
    onCreated={({ gl, camera }) => {
      camera.lookAt(0, 1.31, 0);
      gl.domElement.addEventListener("webglcontextlost", props.onError, { once: true });
    }}
  >
    <Suspense fallback={null}>
      <Character {...props} />
    </Suspense>
  </Canvas>
);
