import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useMemo, useRef } from "react";
import WorldDisplay from "./scene/WorldDisplay";
import {
  AdditiveBlending,
  Color,
  Group,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";

type CyberSceneProps = {
  introComplete: boolean;
  reducedMotion: boolean;
};

type SceneRigProps = CyberSceneProps;

const planetCenter = new Vector3(0, -0.2, -4);
const planetRadius = 8;
const cameraEyeHeight = 0.42;
const cameraSpeed = 0.085;
const cameraLeadAngle = 0.16;
const surfaceUp = new Vector3(0, 1, 0);

type SurfaceFeature = {
  color: string;
  height: number;
  lat: number;
  lon: number;
  radius: number;
};

type EquatorInstallation = {
  accent: string;
  label: string;
  lon: number;
  media?: {
    kind: "image" | "video";
    src: string;
  };
  side: -1 | 1;
};

function surfaceNormal(lat: number, lon: number) {
  const phi = MathUtils.degToRad(90 - lat);
  const theta = MathUtils.degToRad(lon);

  return new Vector3(
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta),
  ).normalize();
}

function surfacePoint(lat: number, lon: number, offset = 0) {
  return planetCenter
    .clone()
    .add(surfaceNormal(lat, lon).multiplyScalar(planetRadius + offset));
}

function orientationFromSurface(lat: number, lon: number) {
  return new Quaternion().setFromUnitVectors(surfaceUp, surfaceNormal(lat, lon));
}

function orientationFromEquator(angle: number) {
  const normal = new Vector3(Math.cos(angle), 0, Math.sin(angle)).normalize();
  const tangent = new Vector3(-Math.sin(angle), 0, Math.cos(angle)).normalize();
  const crossTrack = normal.clone().cross(tangent).normalize();

  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(crossTrack, normal, tangent),
  );
}

function equatorPoint(angle: number, offset = 0) {
  return planetCenter
    .clone()
    .add(new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(planetRadius + offset));
}

const surfaceFeatures: SurfaceFeature[] = [
  { color: "#39ffbe", height: 0.82, lat: 4, lon: 24, radius: 0.052 },
  { color: "#7c5cff", height: 1.08, lat: -8, lon: 66, radius: 0.045 },
  { color: "#ff4fd8", height: 0.7, lat: 11, lon: 112, radius: 0.05 },
  { color: "#ffd166", height: 0.5, lat: -13, lon: 158, radius: 0.04 },
  { color: "#39ffbe", height: 0.9, lat: 7, lon: 214, radius: 0.048 },
  { color: "#7c5cff", height: 0.62, lat: -5, lon: 282, radius: 0.044 },
  { color: "#ff4fd8", height: 0.78, lat: 14, lon: 322, radius: 0.046 },
];

const equatorInstallations: EquatorInstallation[] = [
  { accent: "#39ffbe", label: "SIM", lon: 18, side: 1 },
  {
    accent: "#7c5cff",
    label: "OPS",
    lon: 72,
    side: -1,
    media: { kind: "image", src: "/favicon.svg" },
  },
  {
    accent: "#ff4fd8",
    label: "DATA",
    lon: 128,
    side: 1,
    media: { kind: "video", src: "/media/loaves-and-fishes-trailer.mp4" },
  },
  { accent: "#ffd166", label: "LAB", lon: 196, side: -1 },
  { accent: "#39ffbe", label: "LINK", lon: 266, side: 1 },
  { accent: "#7c5cff", label: "BUILD", lon: 324, side: -1 },
];

function FlightCamera({ introComplete, reducedMotion }: SceneRigProps) {
  const { camera } = useThree();
  const startTime = useRef<number | null>(null);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();

    if (!introComplete && !reducedMotion) {
      startTime.current = null;
      const introPosition = equatorPoint(-0.74, 2.75);
      const introTarget = equatorPoint(-0.36, 0.24).add(new Vector3(0, 0.38, 0));
      const introNormal = introPosition.clone().sub(planetCenter).normalize();

      camera.up.copy(introNormal);
      camera.position.copy(introPosition);
      camera.lookAt(introTarget);
      return;
    }

    startTime.current ??= elapsed;
    const flightTime = reducedMotion ? 0 : elapsed - startTime.current;
    const angle = flightTime * cameraSpeed - 0.74;
    const position = equatorPoint(angle, cameraEyeHeight);
    const normal = position.clone().sub(planetCenter).normalize();
    const ahead = equatorPoint(angle + cameraLeadAngle, 0.32).add(normal.clone().multiplyScalar(0.18));

    camera.up.copy(normal);
    camera.position.copy(position);
    camera.lookAt(ahead);
  });

  return null;
}

function CyberPlanet({ reducedMotion }: { reducedMotion: boolean }) {
  const atmosphere = useRef<Group>(null);
  const featureData = useMemo(
    () =>
      surfaceFeatures.map((feature) => ({
        ...feature,
        position: surfacePoint(feature.lat, feature.lon, feature.height / 2 + 0.035),
        nodePosition: surfacePoint(feature.lat, feature.lon, feature.height + 0.12),
        quaternion: orientationFromSurface(feature.lat, feature.lon),
      })),
    [],
  );

  useFrame(({ clock }) => {
    if (atmosphere.current && !reducedMotion) {
      atmosphere.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.1) * 0.015;
    }
  });

  return (
    <group>
      <mesh position={planetCenter}>
        <sphereGeometry args={[planetRadius, 96, 96]} />
        <meshStandardMaterial
          color="#06141c"
          emissive="#064836"
          emissiveIntensity={0.46}
          metalness={0.22}
          roughness={0.58}
        />
      </mesh>

      <group ref={atmosphere} position={planetCenter}>
        <mesh scale={[1.004, 1.004, 1.004]}>
          <sphereGeometry args={[planetRadius, 48, 48]} />
          <meshBasicMaterial color="#39ffbe" wireframe transparent opacity={0.18} />
        </mesh>
        <mesh rotation={[0.18, 0.22, 0.08]} scale={[1.007, 1.007, 1.007]}>
          <sphereGeometry args={[planetRadius, 32, 32]} />
          <meshBasicMaterial color="#7c5cff" wireframe transparent opacity={0.1} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[planetRadius + 0.045, 0.018, 10, 256]} />
          <meshBasicMaterial
            color="#39ffbe"
            transparent
            opacity={0.82}
            blending={AdditiveBlending}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[planetRadius + 0.1, 0.006, 8, 256]} />
          <meshBasicMaterial
            color="#ff4fd8"
            transparent
            opacity={0.44}
            blending={AdditiveBlending}
          />
        </mesh>
      </group>

      {featureData.map((feature) => (
        <group
          key={`${feature.color}-${feature.lat}-${feature.lon}`}
          position={feature.position}
          quaternion={feature.quaternion}
        >
          <mesh>
            <cylinderGeometry args={[feature.radius, feature.radius * 1.8, feature.height, 8]} />
            <meshBasicMaterial
              color={new Color(feature.color)}
              transparent
              opacity={0.58}
              blending={AdditiveBlending}
            />
          </mesh>
          <mesh position={[0, feature.height / 2 + 0.07, 0]}>
            <sphereGeometry args={[feature.radius * 2.1, 16, 16]} />
            <meshBasicMaterial color={feature.color} toneMapped={false} />
          </mesh>
          <pointLight
            position={[0, feature.height / 2 + 0.22, 0]}
            color={feature.color}
            intensity={1.7}
            distance={3.4}
          />
        </group>
      ))}

      {featureData.map((feature) => (
        <mesh key={`node-${feature.color}-${feature.lon}`} position={feature.nodePosition}>
          <sphereGeometry args={[feature.radius * 1.45, 12, 12]} />
          <meshBasicMaterial color={feature.color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function EquatorSetPieces({ reducedMotion }: { reducedMotion: boolean }) {
  const setPieces = useRef<Group>(null);
  const installationData = useMemo(
    () =>
      equatorInstallations.map((installation) => {
        const baseAngle = MathUtils.degToRad(installation.lon);
        const position = equatorPoint(baseAngle, 0.82);
        const quaternion = orientationFromEquator(baseAngle);

        return {
          ...installation,
          index: installation.lon,
          position,
          quaternion,
        };
      }),
    [],
  );

  useFrame(({ clock }) => {
    if (setPieces.current && !reducedMotion) {
      setPieces.current.children.forEach((child, index) => {
        const source = installationData[index];
        child.position.copy(source.position);
        child.translateY(Math.sin(clock.getElapsedTime() * 0.9 + index) * 0.035);
      });
    }
  });

  return (
    <group ref={setPieces}>
      {installationData.map((installation) => (
        <group
          key={`${installation.label}-${installation.index}`}
          position={installation.position}
          quaternion={installation.quaternion}
        >
          <WorldDisplay accent={installation.accent} media={installation.media} />

          <group position={[0, 0.5, -0.52]} rotation={[0, 0.08 * installation.side, 0]}>
            {[
              [-0.58, 0.24, 0.48, 0.82, 0.06],
              [-0.16, 0.42, 0.34, 1.04, -0.1],
              [0.28, 0.2, 0.46, 0.72, 0.15],
              [0.66, 0.48, 0.32, 0.88, -0.18],
            ].map(([x, y, width, height, rotation]) => (
              <mesh
                key={`${installation.label}-glass-${x}`}
                position={[x, y, 0]}
                rotation={[0, 0, rotation]}
              >
                <boxGeometry args={[width, height, 0.018]} />
                <meshBasicMaterial
                  color={installation.accent}
                  transparent
                  opacity={0.18}
                  blending={AdditiveBlending}
                />
              </mesh>
            ))}
          </group>

          <pointLight
            position={[0, 1.1, 0.12]}
            color={installation.accent}
            intensity={1.9}
            distance={4.2}
          />
        </group>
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
      <fog attach="fog" args={["#02050b", 7, 24]} />
      <ambientLight intensity={0.38} />
      <directionalLight position={[4, 8, 5]} intensity={1.8} color="#e8fbff" />
      <pointLight position={[6, 3, -2]} intensity={3.2} color="#7c5cff" />
      <pointLight position={[-4, 2, 3]} intensity={2.8} color="#39ffbe" />
      <CyberPlanet reducedMotion={reducedMotion} />
      <EquatorSetPieces reducedMotion={reducedMotion} />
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
        camera={{ position: [6.4, -0.2, -9.6], fov: 64, near: 0.025, far: 60 }}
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
