import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Points,
  ShaderMaterial,
} from "three";

type CyberSceneProps = {
  introComplete: boolean;
  reducedMotion: boolean;
};

type SceneRigProps = CyberSceneProps;

const planetCenter = { x: 2.1, y: -0.35, z: -18 };
const cameraTarget = { x: 2.1, y: -0.35, z: -18 };
const approachDuration = 18;
const orbitRadius = 11.4;
const orbitSpeed = 0.092;

const particleVertexShader = `
  uniform float uTime;
  attribute float aSpeed;
  attribute float aSize;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * aSpeed + position.z * 0.08) * 0.18;
    p.y += cos(uTime * aSpeed + position.x * 0.08) * 0.12;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * (38.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const particleFragmentShader = `
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    float alpha = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(0.25, 1.0, 0.78, alpha * 0.82);
  }
`;

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function lerp(start: number, end: number, amount: number) {
  return start + (end - start) * amount;
}

function FlightCamera({ introComplete, reducedMotion }: SceneRigProps) {
  const { camera } = useThree();
  const startTime = useRef<number | null>(null);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();

    if (reducedMotion) {
      camera.position.set(1.2, 2.55, -7.8);
      camera.lookAt(cameraTarget.x, cameraTarget.y - 0.15, cameraTarget.z);
      return;
    }

    if (!introComplete) {
      startTime.current = null;
      camera.position.set(0, 1.8, 7.5);
      camera.lookAt(cameraTarget.x, cameraTarget.y + 1.3, cameraTarget.z);
      return;
    }

    startTime.current ??= elapsed;
    const flightTime = elapsed - startTime.current;
    const approach = Math.min(1, flightTime / approachDuration);
    const easedApproach = easeInOutCubic(approach);
    const orbitTime = Math.max(0, flightTime - approachDuration);
    const orbitAngle = orbitTime * orbitSpeed;
    const orbitX = planetCenter.x + Math.sin(orbitAngle) * orbitRadius;
    const orbitZ = planetCenter.z + Math.cos(orbitAngle) * orbitRadius;
    const orbitY = planetCenter.y + 1.45 + Math.sin(orbitAngle * 0.62) * 0.42;

    camera.position.set(
      lerp(0, orbitX, easedApproach),
      lerp(2.8, orbitY, easedApproach),
      lerp(7.5, orbitZ, easedApproach),
    );

    const lookY = lerp(
      cameraTarget.y + 1.65,
      cameraTarget.y - 0.08 + Math.sin(orbitAngle * 0.48) * 0.16,
      easedApproach,
    );
    camera.lookAt(cameraTarget.x, lookY, cameraTarget.z);
  });

  return null;
}

function CyberParticles({ reducedMotion }: { reducedMotion: boolean }) {
  const points = useRef<Points>(null);
  const particleCount = reducedMotion ? 280 : 720;

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i += 1) {
      const radius = 16 + Math.random() * 26;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
      positions[i * 3 + 1] = Math.cos(phi) * radius * 0.55;
      positions[i * 3 + 2] = planetCenter.z + Math.sin(phi) * Math.sin(theta) * radius;
      speeds[i] = 0.15 + Math.random() * 0.85;
      sizes[i] = 1.2 + Math.random() * 2.8;
    }

    const generatedGeometry = new BufferGeometry();
    generatedGeometry.setAttribute("position", new BufferAttribute(positions, 3));
    generatedGeometry.setAttribute("aSpeed", new BufferAttribute(speeds, 1));
    generatedGeometry.setAttribute("aSize", new BufferAttribute(sizes, 1));

    const generatedMaterial = new ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    return { geometry: generatedGeometry, material: generatedMaterial };
  }, [particleCount]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = reducedMotion ? 0 : clock.getElapsedTime();
    if (points.current && !reducedMotion) {
      points.current.rotation.y = clock.getElapsedTime() * 0.012;
      points.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.06) * 0.05;
    }
  });

  return <points ref={points} geometry={geometry} material={material} />;
}

function CyberPlanet({ reducedMotion }: { reducedMotion: boolean }) {
  const planet = useRef<Group>(null);
  const orbitals = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (reducedMotion) {
      return;
    }

    const elapsed = clock.getElapsedTime();
    if (planet.current) {
      planet.current.rotation.y = elapsed * 0.08;
      planet.current.rotation.z = Math.sin(elapsed * 0.12) * 0.035;
    }
    if (orbitals.current) {
      orbitals.current.rotation.y = elapsed * 0.16;
      orbitals.current.rotation.x = 0.55 + Math.sin(elapsed * 0.08) * 0.08;
    }
  });

  return (
    <group position={[planetCenter.x, planetCenter.y, planetCenter.z]}>
      <group ref={planet}>
        <mesh>
          <sphereGeometry args={[0.96, 64, 64]} />
          <meshStandardMaterial
            color="#061b25"
            emissive="#0ba37e"
            emissiveIntensity={0.5}
            metalness={0.28}
            roughness={0.36}
          />
        </mesh>
        <mesh rotation={[0.15, -0.25, 0.08]} scale={[1.018, 1.018, 1.018]}>
          <sphereGeometry args={[0.96, 32, 32]} />
          <meshBasicMaterial color="#39ffbe" wireframe transparent opacity={0.28} />
        </mesh>
        <mesh rotation={[-0.55, 0.38, 0.2]} scale={[1.03, 1.03, 1.03]}>
          <sphereGeometry args={[0.96, 24, 24]} />
          <meshBasicMaterial color="#ff4fd8" wireframe transparent opacity={0.12} />
        </mesh>
        <mesh scale={[1.24, 1.24, 1.24]}>
          <sphereGeometry args={[0.96, 48, 48]} />
          <meshBasicMaterial
            color="#39ffbe"
            transparent
            opacity={0.08}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      <group ref={orbitals} rotation={[0.55, 0, -0.2]}>
        <mesh>
          <torusGeometry args={[1.42, 0.009, 8, 160]} />
          <meshBasicMaterial color="#39ffbe" transparent opacity={0.62} />
        </mesh>
        <mesh rotation={[0.45, 0.15, 0.7]}>
          <torusGeometry args={[1.72, 0.007, 8, 160]} />
          <meshBasicMaterial color="#7c5cff" transparent opacity={0.45} />
        </mesh>
        <mesh rotation={[-0.32, 0.42, -0.48]}>
          <torusGeometry args={[1.98, 0.006, 8, 160]} />
          <meshBasicMaterial color="#ff4fd8" transparent opacity={0.35} />
        </mesh>
      </group>

      <mesh position={[1.38, 0.34, 0.12]}>
        <sphereGeometry args={[0.052, 16, 16]} />
        <meshBasicMaterial color="#ffd166" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.4, 1.9]} color="#39ffbe" intensity={4.5} distance={8} />
      <pointLight position={[-2.4, 1.6, 2.6]} color="#7c5cff" intensity={3.5} distance={9} />
    </group>
  );
}

function HologramBeams({ reducedMotion }: { reducedMotion: boolean }) {
  const beams = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (beams.current && !reducedMotion) {
      beams.current.rotation.y = clock.getElapsedTime() * -0.035;
    }
  });

  return (
    <group ref={beams} position={[planetCenter.x, planetCenter.y, planetCenter.z]}>
      {[
        ["#39ffbe", -2.7, 0.22, 0.32],
        ["#7c5cff", 2.25, -0.2, -0.42],
        ["#ff4fd8", -0.65, 1.9, 1.24],
      ].map(([color, x, y, rotation]) => (
        <mesh
          key={`${color}-${x}`}
          position={[Number(x), Number(y), 0]}
          rotation={[0, 0, Number(rotation)]}
        >
          <boxGeometry args={[0.025, 1.65, 0.025]} />
          <meshBasicMaterial
            color={new Color(String(color))}
            transparent
            opacity={0.42}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}

const SceneRig = memo(function SceneRig({
  introComplete,
  reducedMotion,
}: SceneRigProps) {
  return (
    <>
      <FlightCamera introComplete={introComplete} reducedMotion={reducedMotion} />
      <color attach="background" args={["#02050b"]} />
      <fog attach="fog" args={["#02050b", 11, 42]} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[5, 5, 6]} intensity={1.7} color="#e8fbff" />
      <pointLight position={[-4, 3, -7]} intensity={3.6} color="#7c5cff" />
      <pointLight position={[5, -1, -18]} intensity={3.2} color="#39ffbe" />
      <CyberParticles reducedMotion={reducedMotion} />
      <CyberPlanet reducedMotion={reducedMotion} />
      <HologramBeams reducedMotion={reducedMotion} />
    </>
  );
});

export default function CyberScene({
  introComplete,
  reducedMotion,
}: CyberSceneProps) {
  return (
    <div className="scene-layer" aria-hidden="true">
      <Canvas
        dpr={[1, 1.65]}
        camera={{ position: [0, 1.8, 7.5], fov: 58 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
        }}
      >
        <SceneRig introComplete={introComplete} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
