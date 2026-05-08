import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  LinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  PointLight,
  Points,
  ShaderMaterial,
  SRGBColorSpace,
  VideoTexture,
} from "three";
import { projects } from "../data/portfolio";

type CyberSceneProps = {
  introComplete: boolean;
  reducedMotion: boolean;
};

type SceneRigProps = CyberSceneProps;

const wallPositions = [-7, -18, -31, -46];
const trailerVideoSrc = "/media/loaves-and-fishes-trailer.mp4";

const particleVertexShader = `
  uniform float uTime;
  attribute float aSpeed;
  void main() {
    vec3 p = position;
    p.z = mod(p.z + uTime * aSpeed, 70.0) - 35.0;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = 2.0 * (1.0 + aSpeed) * (40.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const particleFragmentShader = `
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    float alpha = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(0.25, 1.0, 0.78, alpha);
  }
`;

function FlightCamera({ introComplete, reducedMotion }: SceneRigProps) {
  const { camera } = useThree();

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const activation = introComplete ? 1 : 0;
    const eased = reducedMotion ? 1 : Math.min(1, Math.max(0, elapsed - 1.1) / 9);
    const flightZ = activation * (reducedMotion ? -16 : -2 - eased * 42);

    camera.position.x = Math.sin(elapsed * 0.28) * 0.55 * activation;
    camera.position.y = 1.6 + Math.sin(elapsed * 0.42) * 0.22 * activation;
    camera.position.z = flightZ;
    camera.lookAt(0, 0.45, flightZ - 8);
  });

  return null;
}

function CyberParticles({ reducedMotion }: { reducedMotion: boolean }) {
  const points = useRef<Points>(null);
  const particleCount = reducedMotion ? 220 : 520;

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = Math.random() * -70;
      speeds[i] = 0.25 + Math.random() * 1.5;
    }

    const generatedGeometry = new BufferGeometry();
    generatedGeometry.setAttribute(
      "position",
      new BufferAttribute(positions, 3),
    );
    generatedGeometry.setAttribute("aSpeed", new BufferAttribute(speeds, 1));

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
    if (points.current) {
      points.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.08) * 0.08;
    }
  });

  return <points ref={points} geometry={geometry} material={material} />;
}

function Spaceship({ reducedMotion }: { reducedMotion: boolean }) {
  const ship = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!ship.current || reducedMotion) {
      return;
    }
    ship.current.rotation.z = Math.sin(clock.getElapsedTime() * 2.3) * 0.08;
    ship.current.position.y = -0.68 + Math.sin(clock.getElapsedTime() * 1.4) * 0.06;
  });

  return (
    <group ref={ship} position={[0, -0.68, -5.2]} rotation={[0.08, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.42, 1.45, 4]} />
        <meshStandardMaterial
          color="#dffcff"
          emissive="#39ffbe"
          emissiveIntensity={0.35}
          metalness={0.68}
          roughness={0.24}
        />
      </mesh>
      <mesh position={[0, -0.05, 0.68]} scale={[1.55, 0.1, 0.34]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#7c5cff"
          emissive="#7c5cff"
          emissiveIntensity={0.5}
        />
      </mesh>
      <mesh position={[0, 0, 0.98]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshBasicMaterial color="#ff4fd8" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0, 1.4]} color="#ff4fd8" intensity={4} distance={8} />
    </group>
  );
}

type GlassShard = {
  geometry: BufferGeometry;
  home: [number, number, number];
  burst: [number, number, number];
  spin: [number, number, number];
  color: string;
  opacity: number;
};

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createTriangleShard(
  points: Array<[number, number, number]>,
): { geometry: BufferGeometry; center: [number, number, number] } {
  const center: [number, number, number] = [
    (points[0][0] + points[1][0] + points[2][0]) / 3,
    (points[0][1] + points[1][1] + points[2][1]) / 3,
    0,
  ];
  const vertices = new Float32Array(
    points.flatMap(([x, y, z]) => [x - center[0], y - center[1], z]),
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();

  return { geometry, center };
}

function createGlassShards(index: number): GlassShard[] {
  const sheetWidth = 5.8 + index * 0.16;
  const sheetHeight = 3.05 + index * 0.04;
  const columns = 7;
  const rows = 5;
  const cellWidth = sheetWidth / columns;
  const cellHeight = sheetHeight / rows;
  const shards: GlassShard[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const x0 = -sheetWidth / 2 + column * cellWidth;
      const x1 = x0 + cellWidth;
      const y0 = -sheetHeight / 2 + row * cellHeight;
      const y1 = y0 + cellHeight;
      const diagonalForward = (row + column + index) % 2 === 0;
      const triangles: Array<Array<[number, number, number]>> = diagonalForward
        ? [
            [
              [x0, y0, 0],
              [x1, y0, 0],
              [x1, y1, 0],
            ],
            [
              [x0, y0, 0],
              [x1, y1, 0],
              [x0, y1, 0],
            ],
          ]
        : [
            [
              [x0, y0, 0],
              [x1, y0, 0],
              [x0, y1, 0],
            ],
            [
              [x1, y0, 0],
              [x1, y1, 0],
              [x0, y1, 0],
            ],
          ];

      triangles.forEach((triangle, triangleIndex) => {
        const { geometry, center } = createTriangleShard(triangle);
        const distanceFromCenter = Math.hypot(center[0], center[1]);
        const directionX = center[0] === 0 ? (triangleIndex === 0 ? -1 : 1) : Math.sign(center[0]);
        const directionY = center[1] === 0 ? (row < rows / 2 ? -1 : 1) : Math.sign(center[1]);
        const lift = 0.7 + distanceFromCenter * 0.38;

        shards.push({
          geometry,
          home: [center[0], center[1], 0],
          burst: [
            directionX * (0.55 + Math.abs(center[0]) * 0.34 + triangleIndex * 0.12),
            directionY * lift,
            -0.55 - distanceFromCenter * 0.26 - triangleIndex * 0.18,
          ],
          spin: [
            directionY * (0.85 + row * 0.09),
            directionX * (0.95 + column * 0.06),
            directionX * directionY * (0.65 + triangleIndex * 0.32),
          ],
          color: triangleIndex === 0 ? "#dffcff" : "#90fff0",
          opacity: 0.42 + ((row + column) % 3) * 0.1,
        });
      });
    }
  }

  return shards;
}

function BreakWall({
  z,
  index,
  reducedMotion,
}: {
  z: number;
  index: number;
  reducedMotion: boolean;
}) {
  const wall = useRef<Group>(null);
  const pane = useRef<Mesh>(null);
  const glint = useRef<PointLight>(null);
  const shardRefs = useRef<Mesh[]>([]);
  const shatterProgress = useRef(reducedMotion ? 0.62 : 0);
  const shards = useMemo(() => createGlassShards(index), [index]);

  useFrame(({ clock, camera }) => {
    const group = wall.current;
    if (!group) {
      return;
    }

    const proximity = Math.max(0, 1 - Math.abs(camera.position.z - z) / 5.5);
    shatterProgress.current = reducedMotion
      ? Math.max(shatterProgress.current, 0.62)
      : Math.max(shatterProgress.current, proximity);

    const burst = smoothstep(0.18, 1, shatterProgress.current);
    const elapsed = clock.getElapsedTime();
    group.scale.setScalar(1 + burst * 0.05);

    if (pane.current) {
      const paneMaterial = pane.current.material;
      if (paneMaterial instanceof MeshPhysicalMaterial) {
        paneMaterial.opacity = 0.34 * (1 - burst);
      }
      pane.current.visible = burst < 0.96;
    }

    if (glint.current) {
      glint.current.intensity = 1.4 + burst * 4.5;
      glint.current.position.x = Math.sin(elapsed * 2.1 + index) * 1.8;
      glint.current.position.y = Math.cos(elapsed * 1.7 + index) * 0.9;
    }

    shardRefs.current.forEach((shard, shardIndex) => {
      const shardData = shards[shardIndex];
      if (!shardData) {
        return;
      }

      const shimmer = reducedMotion
        ? 0
        : Math.sin(elapsed * 2.6 + shardIndex * 0.8) * 0.035 * burst;
      shard.position.set(
        shardData.home[0] + shardData.burst[0] * burst + shimmer,
        shardData.home[1] + shardData.burst[1] * burst,
        shardData.home[2] + shardData.burst[2] * burst,
      );
      shard.rotation.set(
        shardData.spin[0] * burst,
        shardData.spin[1] * burst,
        shardData.spin[2] * burst + shimmer,
      );
      shard.scale.setScalar(0.96 + burst * 0.08);

      const shardMaterial = shard.material;
      if (shardMaterial instanceof MeshPhysicalMaterial) {
        shardMaterial.opacity = shardData.opacity * burst;
        shardMaterial.emissiveIntensity = 0.1 + burst * 0.35;
      }
    });
  });

  return (
    <group ref={wall} position={[0, 0.2, z]}>
      <mesh ref={pane}>
        <planeGeometry args={[5.8 + index * 0.16, 3.05 + index * 0.04]} />
        <meshPhysicalMaterial
          color="#c8fffb"
          emissive={index % 2 === 0 ? "#39ffbe" : "#ff4fd8"}
          emissiveIntensity={0.16}
          metalness={0.02}
          opacity={0.34}
          roughness={0.04}
          side={DoubleSide}
          transparent
        />
      </mesh>
      {shards.map((shard, shardIndex) => (
        <mesh
          key={shardIndex}
          geometry={shard.geometry}
          ref={(node) => {
            if (node) shardRefs.current[shardIndex] = node;
          }}
          position={shard.home}
        >
          <meshPhysicalMaterial
            color={shard.color}
            emissive={index % 2 === 0 ? "#39ffbe" : "#ff4fd8"}
            emissiveIntensity={0.1}
            metalness={0.08}
            opacity={0}
            roughness={0.02}
            side={DoubleSide}
            transparent
          />
        </mesh>
      ))}
      <pointLight
        ref={glint}
        color={index % 2 === 0 ? "#39ffbe" : "#ff4fd8"}
        distance={7}
        intensity={1.4}
      />
    </group>
  );
}

function useProjectedVideoTexture(videoSrc?: string) {
  const [texture, setTexture] = useState<VideoTexture | null>(null);

  useEffect(() => {
    if (!videoSrc) {
      return undefined;
    }

    const video = document.createElement("video");
    video.src = videoSrc;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    const generatedTexture = new VideoTexture(video);
    generatedTexture.colorSpace = SRGBColorSpace;
    generatedTexture.minFilter = LinearFilter;
    generatedTexture.magFilter = LinearFilter;
    setTexture(generatedTexture);

    const playVideo = () => {
      const playPromise = video.play();
      if (playPromise) {
        playPromise.catch(() => {
          window.addEventListener("pointerdown", playVideo, { once: true });
        });
      }
    };

    playVideo();

    return () => {
      window.removeEventListener("pointerdown", playVideo);
      video.pause();
      video.removeAttribute("src");
      video.load();
      generatedTexture.dispose();
    };
  }, [videoSrc]);

  return texture;
}

function MediaDisplay({
  title,
  tag,
  accent,
  index,
  reducedMotion,
  videoSrc,
}: {
  title: string;
  tag: string;
  accent: string;
  index: number;
  reducedMotion: boolean;
  videoSrc?: string;
}) {
  const group = useRef<Group>(null);
  const side = index % 2 === 0 ? -1 : 1;
  const z = -12 - index * 10;
  const videoTexture = useProjectedVideoTexture(videoSrc);

  useFrame(({ clock }) => {
    if (!group.current || reducedMotion) {
      return;
    }
    group.current.rotation.y =
      side * 0.33 + Math.sin(clock.getElapsedTime() * 0.7 + index) * 0.12;
    group.current.position.y = 0.65 + Math.sin(clock.getElapsedTime() * 0.8 + index) * 0.18;
  });

  return (
    <group ref={group} position={[side * 3.4, 0.65, z]} rotation={[0, side * 0.33, 0]}>
      <mesh>
        <boxGeometry args={[2.6, 1.48, 0.08]} />
        <meshStandardMaterial
          color="#081426"
          emissive={new Color(accent)}
          emissiveIntensity={0.24}
          roughness={0.5}
        />
      </mesh>
      <mesh position={[0, 0, 0.052]}>
        <planeGeometry args={[2.34, 1.22]} />
        {videoTexture ? (
          <meshBasicMaterial map={videoTexture} toneMapped={false} />
        ) : (
          <meshBasicMaterial color={accent} transparent opacity={0.34} toneMapped={false} />
        )}
      </mesh>
      {videoTexture ? (
        <mesh position={[0, 0, 0.1]}>
          <planeGeometry args={[2.42, 1.3]} />
          <meshBasicMaterial color={accent} transparent opacity={0.16} wireframe />
        </mesh>
      ) : (
        <>
          {[-0.58, -0.22, 0.16, 0.54].map((x, barIndex) => (
            <mesh
              key={x}
              position={[x, -0.3, 0.09]}
              scale={[0.18, 0.3 + barIndex * 0.12, 0.05]}
            >
              <boxGeometry args={[1, 1, 1]} />
              <meshBasicMaterial color={barIndex % 2 === 0 ? accent : "#ffffff"} transparent opacity={0.82} />
            </mesh>
          ))}
          <mesh position={[0, 0.32, 0.1]} scale={[1.55, 0.08, 0.05]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color={accent} transparent opacity={0.88} />
          </mesh>
          <mesh position={[0, 0.12, 0.1]} scale={[1.06, 0.05, 0.05]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.72} />
          </mesh>
        </>
      )}
      <pointLight color={accent} intensity={1.8} distance={5} />
    </group>
  );
}

function NeonGrid() {
  return (
    <group position={[0, -1.6, -22]}>
      <gridHelper args={[42, 42, "#39ffbe", "#172d45"]} />
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[42, 80]} />
        <meshBasicMaterial color="#041018" transparent opacity={0.46} />
      </mesh>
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
      <fog attach="fog" args={["#02050b", 9, 54]} />
      <ambientLight intensity={0.36} />
      <directionalLight position={[4, 5, 8]} intensity={1.8} color="#e8fbff" />
      <pointLight position={[-3, 2, -8]} intensity={4} color="#7c5cff" />
      <pointLight position={[4, 1, -22]} intensity={3} color="#39ffbe" />
      <CyberParticles reducedMotion={reducedMotion} />
      <NeonGrid />
      <Spaceship reducedMotion={reducedMotion} />
      {wallPositions.map((z, index) => (
        <BreakWall key={z} z={z} index={index} reducedMotion={reducedMotion} />
      ))}
      {projects.map((project, index) => (
        <MediaDisplay
          key={project.title}
          title={project.title}
          tag={project.tag}
          accent={project.accent}
          index={index}
          reducedMotion={reducedMotion}
          videoSrc={index === 0 ? trailerVideoSrc : undefined}
        />
      ))}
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
        camera={{ position: [0, 1.6, 8], fov: 62 }}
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
