"use client";

import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";

function Particles() {
  const pointsRef = useRef(null);
  const count = 80; // Reduced from 120 for better performance

  const [positions] = useState(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      arr[i] = (Math.random() - 0.5) * 15;
      arr[i + 1] = (Math.random() - 0.5) * 15;
      arr[i + 2] = (Math.random() - 0.5) * 10 - 2;
    }
    return arr;
  });

  useFrame((state) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = state.clock.getElapsedTime() * 0.012;
    pointsRef.current.rotation.x = state.clock.getElapsedTime() * 0.006;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color="#FB64B6"
        sizeAttenuation
        transparent
        opacity={0.35}
      />
    </points>
  );
}

export default function ThreeCanvas() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 75 }}
      gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
      dpr={[1, 1]} // Cap at 1x DPR for performance
    >
      <ambientLight intensity={0.5} />
      <Particles />
    </Canvas>
  );
}
