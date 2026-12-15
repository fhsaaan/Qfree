"use client";

import { useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Line, Sphere, Text } from "@react-three/drei";
import * as THREE from "three";

interface BlochSphereProps {
  theta: number;
  phi: number;
  className?: string;
}

const emptySubscribe = () => () => {};
const getReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Vector({ theta, phi }: { theta: number; phi: number }) {
  const x = Math.sin(theta) * Math.cos(phi);
  const y = Math.cos(theta);
  const z = Math.sin(theta) * Math.sin(phi);

  const endPoint = new THREE.Vector3(x, y, z);
  const origin = new THREE.Vector3(0, 0, 0);

  return (
    <group>
      <Line points={[origin, endPoint]} color="#2BC48A" lineWidth={3} />
      <Sphere args={[0.045, 16, 16]} position={endPoint}>
        <meshBasicMaterial color="#2BC48A" />
      </Sphere>
    </group>
  );
}

export function BlochSphere({ theta = 0, phi = 0, className = "" }: BlochSphereProps) {
  const prefersReducedMotion = useSyncExternalStore(
    emptySubscribe,
    getReducedMotion,
    () => false
  );

  return (
    <div
      role="img"
      aria-label={`Bloch sphere state vector at polar angle ${theta.toFixed(
        2
      )} radians and azimuthal angle ${phi.toFixed(2)} radians`}
      className={`w-full aspect-square rounded-xl border border-[#233B54] bg-[#0D1B2A] overflow-hidden relative ${className}`}
    >
      <Canvas camera={{ position: [2.1, 1.9, 2.1], fov: 44 }}>
        <ambientLight intensity={0.6} />
        <pointLight position={[10, 10, 10]} />
        <OrbitControls
          enableZoom={false}
          autoRotate={!prefersReducedMotion}
          autoRotateSpeed={1.5}
        />

        <Sphere args={[1, 32, 32]}>
          <meshBasicMaterial color="#334155" wireframe transparent opacity={0.35} />
        </Sphere>

        <Line
          points={Array.from({ length: 65 }).map((_, i) => {
            const angle = (i / 64) * Math.PI * 2;
            return new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
          })}
          color="#475569"
          lineWidth={1}
        />

        <Line points={[[-1.2, 0, 0], [1.2, 0, 0]]} color="#F87171" lineWidth={1} />
        <Line points={[[0, -1.2, 0], [0, 1.2, 0]]} color="#2BC48A" lineWidth={1} />
        <Line points={[[0, 0, -1.2], [0, 0, 1.2]]} color="#FBBF24" lineWidth={1} />

        <Text position={[1.38, 0, 0]} color="#F87171" fontSize={0.15}>
          X
        </Text>
        <Text position={[0, 1.38, 0]} color="#2BC48A" fontSize={0.15}>
          |0⟩
        </Text>
        <Text position={[0, -1.38, 0]} color="#2BC48A" fontSize={0.15}>
          |1⟩
        </Text>
        <Text position={[0, 0, 1.38]} color="#FBBF24" fontSize={0.15}>
          Y
        </Text>

        <Vector theta={theta} phi={phi} />
      </Canvas>
    </div>
  );
}
