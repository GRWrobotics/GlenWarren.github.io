import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import WorldDisplay from "./scene/WorldDisplay";
import {
  AdditiveBlending,
  Color,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";

type CyberSceneProps = {
  introComplete: boolean;
  playModeActive: boolean;
  reducedMotion: boolean;
  onPlayModeExit: () => void;
};

type SceneRigProps = CyberSceneProps;

const planetCenter = new Vector3(0, -0.2, -4);
const planetRadius = 8;
const cameraEyeHeight = 0.42;
const autopilotSpeed = 0.085;
const autopilotLeadAngle = 0.16;
const playMoveSpeed = 2.8;
const lookSensitivity = 0.0022;
const maxPitch = MathUtils.degToRad(80);
const exitTransitionDuration = 1.35;
const projectileSpeed = 2;
const projectileLifetime = 1.6;
const projectileSpawnDistance = 0.34;
const projectileRadius = 0.045;
const explosionLifetime = 0.34;
const surfaceUp = new Vector3(0, 1, 0);
const fallbackForward = new Vector3(0, 0, 1);
const tmpVector = new Vector3();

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

type InputCode =
  | "KeyW"
  | "KeyA"
  | "KeyS"
  | "KeyD"
  | "ArrowUp"
  | "ArrowLeft"
  | "ArrowDown"
  | "ArrowRight";
type InputState = Record<InputCode, boolean>;
type LocalBasis = {
  north: Vector3;
  east: Vector3;
};
type TrackCameraState = {
  angle: number;
  position: Vector3;
  quaternion: Quaternion;
  target: Vector3;
  up: Vector3;
};
type ExitTransitionState = {
  fromPosition: Vector3;
  fromQuaternion: Quaternion;
  fromUp: Vector3;
  startTime: number;
  targetAngle: number;
};
type Projectile = {
  age: number;
  id: number;
  position: Vector3;
  velocity: Vector3;
};
type Explosion = {
  age: number;
  color: string;
  id: number;
  position: Vector3;
  radius: number;
};

const movementKeys: InputCode[] = [
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
];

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
  const crossTrack = tangent.clone().cross(normal).normalize();

  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(crossTrack, normal, tangent.clone().negate()),
  );
}

function equatorPoint(angle: number, offset = 0) {
  return planetCenter
    .clone()
    .add(new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(planetRadius + offset));
}

function getLocalBasis(normal: Vector3): LocalBasis {
  const east = surfaceUp.clone().cross(normal);
  if (east.lengthSq() < 1e-6) {
    east.copy(fallbackForward).cross(normal);
  }
  east.normalize();

  return {
    east,
    north: normal.clone().cross(east).normalize(),
  };
}

function signedAngle(from: Vector3, to: Vector3, around: Vector3) {
  const cross = from.clone().cross(to);
  return Math.atan2(cross.dot(around), from.dot(to));
}

function clampPitch(value: number) {
  return Math.max(-maxPitch, Math.min(maxPitch, value));
}

function easeInOutCubic(value: number) {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function getImpactColor(object: Mesh) {
  const materials = Array.isArray(object.material) ? object.material : [object.material];

  for (const material of materials) {
    if (material && "color" in material && material.color instanceof Color) {
      return `#${material.color.getHexString()}`;
    }
  }

  return "#ffd166";
}

function getTrackCameraState(angle: number): TrackCameraState {
  const position = equatorPoint(angle, cameraEyeHeight);
  const up = position.clone().sub(planetCenter).normalize();
  const target = equatorPoint(angle + autopilotLeadAngle, 0.32).add(
    up.clone().multiplyScalar(0.18),
  );
  const quaternion = new Quaternion().setFromRotationMatrix(
    new Matrix4().lookAt(position, target, up),
  );

  return {
    angle,
    position,
    quaternion,
    target,
    up,
  };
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

function FlightCamera({
  introComplete,
  playModeActive,
  reducedMotion,
}: Pick<SceneRigProps, "introComplete" | "playModeActive" | "reducedMotion">) {
  const { camera } = useThree();
  const autopilotStartTime = useRef<number | null>(null);
  const autopilotStartAngle = useRef(-0.74);
  const exitTransition = useRef<ExitTransitionState | null>(null);
  const wasPlayModeActive = useRef(false);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();

    if (playModeActive) {
      wasPlayModeActive.current = true;
      exitTransition.current = null;
      autopilotStartTime.current = null;
      return;
    }

    if (!introComplete && !reducedMotion) {
      wasPlayModeActive.current = false;
      exitTransition.current = null;
      autopilotStartTime.current = null;
      autopilotStartAngle.current = -0.74;
      const introPosition = equatorPoint(-0.74, 2.75);
      const introTarget = equatorPoint(-0.36, 0.24).add(new Vector3(0, 0.38, 0));
      const introNormal = introPosition.clone().sub(planetCenter).normalize();

      camera.up.copy(introNormal);
      camera.position.copy(introPosition);
      camera.lookAt(introTarget);
      return;
    }

    if (wasPlayModeActive.current) {
      wasPlayModeActive.current = false;

      const currentOffset = camera.position.clone().sub(planetCenter);
      const targetAngle = Math.atan2(currentOffset.z, currentOffset.x);

      if (reducedMotion) {
        const trackState = getTrackCameraState(targetAngle);
        autopilotStartAngle.current = targetAngle;
        autopilotStartTime.current = elapsed;
        camera.up.copy(trackState.up);
        camera.position.copy(trackState.position);
        camera.lookAt(trackState.target);
        return;
      }

      exitTransition.current = {
        fromPosition: camera.position.clone(),
        fromQuaternion: camera.quaternion.clone(),
        fromUp: camera.up.clone(),
        startTime: elapsed,
        targetAngle,
      };
    }

    if (exitTransition.current) {
      const transition = exitTransition.current;
      const trackState = getTrackCameraState(transition.targetAngle);
      const progress = Math.min(
        1,
        (elapsed - transition.startTime) / exitTransitionDuration,
      );
      const easedProgress = easeInOutCubic(progress);

      camera.position.lerpVectors(
        transition.fromPosition,
        trackState.position,
        easedProgress,
      );
      camera.quaternion.slerpQuaternions(
        transition.fromQuaternion,
        trackState.quaternion,
        easedProgress,
      );
      camera.up
        .copy(transition.fromUp)
        .lerp(trackState.up, easedProgress)
        .normalize();

      if (progress >= 1) {
        autopilotStartAngle.current = transition.targetAngle;
        autopilotStartTime.current = elapsed;
        exitTransition.current = null;
      }
      return;
    }

    autopilotStartTime.current ??= elapsed;
    const flightTime = reducedMotion ? 0 : elapsed - autopilotStartTime.current;
    const angle = autopilotStartAngle.current + flightTime * autopilotSpeed;
    const trackState = getTrackCameraState(angle);

    camera.up.copy(trackState.up);
    camera.position.copy(trackState.position);
    camera.lookAt(trackState.target);
  });

  return null;
}

function PlayModeController({
  active,
  onExit,
}: {
  active: boolean;
  onExit: () => void;
}) {
  const { camera, gl, scene } = useThree();
  const inputRef = useRef<InputState>({
    KeyW: false,
    KeyA: false,
    KeyS: false,
    KeyD: false,
    ArrowUp: false,
    ArrowLeft: false,
    ArrowDown: false,
    ArrowRight: false,
  });
  const surfaceNormalRef = useRef(new Vector3(1, 0, 0));
  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const lockAcquiredRef = useRef(false);
  const raycasterRef = useRef(new Raycaster());
  const nextEffectIdRef = useRef(0);
  const [projectiles, setProjectiles] = useState<Projectile[]>([]);
  const [explosions, setExplosions] = useState<Explosion[]>([]);

  useEffect(() => {
    if (!active) {
      inputRef.current = {
        KeyW: false,
        KeyA: false,
        KeyS: false,
        KeyD: false,
        ArrowUp: false,
        ArrowLeft: false,
        ArrowDown: false,
        ArrowRight: false,
      };
      lockAcquiredRef.current = false;
      setProjectiles([]);
      setExplosions([]);
      return;
    }

    const currentNormal = camera.position.clone().sub(planetCenter).normalize();
    const basis = getLocalBasis(currentNormal);
    const forward = camera.getWorldDirection(new Vector3());
    const flattenedForward = forward.clone().projectOnPlane(currentNormal);

    surfaceNormalRef.current.copy(currentNormal);
    if (flattenedForward.lengthSq() > 1e-6) {
      flattenedForward.normalize();
      yawRef.current = signedAngle(basis.north, flattenedForward, currentNormal);
    } else {
      yawRef.current = 0;
    }
    pitchRef.current = clampPitch(
      Math.asin(MathUtils.clamp(forward.dot(currentNormal), -0.98, 0.98)),
    );
  }, [active, camera]);

  useEffect(() => {
    const canvas = gl.domElement;
    lockAcquiredRef.current = document.pointerLockElement === canvas;

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === canvas;
      if (locked) {
        lockAcquiredRef.current = true;
        return;
      }

      if (active && lockAcquiredRef.current) {
        onExit();
      }
    };

    const handlePointerLockError = () => {
      if (active) {
        onExit();
      }
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!active || document.pointerLockElement !== canvas) {
        return;
      }

      yawRef.current -= event.movementX * lookSensitivity;
      pitchRef.current = clampPitch(pitchRef.current + event.movementY * lookSensitivity);
    };

    const handleMouseDown = (event: MouseEvent) => {
      if (event.button !== 0 || !active || document.pointerLockElement !== canvas) {
        return;
      }

      const direction = camera.getWorldDirection(new Vector3()).normalize();
      const spawnPosition = camera.position
        .clone()
        .add(direction.clone().multiplyScalar(projectileSpawnDistance));

      setProjectiles((current) => [
        ...current,
        {
          age: 0,
          id: nextEffectIdRef.current++,
          position: spawnPosition,
          velocity: direction.multiplyScalar(projectileSpeed),
        },
      ]);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!active || !movementKeys.includes(event.code as InputCode)) {
        return;
      }

      event.preventDefault();
      inputRef.current[event.code as InputCode] = true;
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!movementKeys.includes(event.code as InputCode)) {
        return;
      }

      event.preventDefault();
      inputRef.current[event.code as InputCode] = false;
    };

    const resetMovement = () => {
      movementKeys.forEach((key) => {
        inputRef.current[key] = false;
      });
    };

    document.addEventListener("pointerlockchange", handlePointerLockChange);
    document.addEventListener("pointerlockerror", handlePointerLockError);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown, { passive: false });
    window.addEventListener("keyup", handleKeyUp, { passive: false });
    window.addEventListener("blur", resetMovement);

    return () => {
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      document.removeEventListener("pointerlockerror", handlePointerLockError);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", resetMovement);
    };
  }, [active, camera, gl, onExit]);

  useFrame((_, delta) => {
    if (!active) {
      return;
    }

    const canvas = gl.domElement;
    const normal = surfaceNormalRef.current.clone();
    const locked = document.pointerLockElement === canvas;
    const basis = getLocalBasis(normal);
    const flattenedForward = basis.north
      .clone()
      .applyAxisAngle(normal, yawRef.current)
      .normalize();
    const right = normal.clone().cross(flattenedForward).normalize();
    const movement = new Vector3();
    const input = inputRef.current;

    if (locked) {
      if (input.KeyW || input.ArrowUp) {
        movement.add(flattenedForward);
      }
      if (input.KeyS || input.ArrowDown) {
        movement.sub(flattenedForward);
      }
      if (input.KeyD || input.ArrowRight) {
        movement.sub(right);
      }
      if (input.KeyA || input.ArrowLeft) {
        movement.add(right);
      }

      if (movement.lengthSq() > 0) {
        const currentPosition = planetCenter.clone().add(
          normal.clone().multiplyScalar(planetRadius + cameraEyeHeight),
        );
        currentPosition.add(movement.normalize().multiplyScalar(playMoveSpeed * delta));
        surfaceNormalRef.current.copy(currentPosition.sub(planetCenter).normalize());
      }
    }

    const updatedNormal = surfaceNormalRef.current.clone();
    const updatedBasis = getLocalBasis(updatedNormal);
    const updatedForward = updatedBasis.north
      .clone()
      .applyAxisAngle(updatedNormal, yawRef.current)
      .normalize();
    const updatedRight = updatedNormal.clone().cross(updatedForward).normalize();
    const lookDirection = updatedForward
      .clone()
      .applyAxisAngle(updatedRight, pitchRef.current)
      .normalize();
    const cameraPosition = planetCenter.clone().add(
      updatedNormal.multiplyScalar(planetRadius + cameraEyeHeight),
    );

    camera.up.copy(surfaceNormalRef.current);
    camera.position.copy(cameraPosition);
    camera.lookAt(tmpVector.copy(cameraPosition).add(lookDirection));

    const newExplosions: Explosion[] = [];

    if (projectiles.length > 0) {
      const raycaster = raycasterRef.current;
      const nextProjectiles: Projectile[] = [];

      for (const projectile of projectiles) {
        const start = projectile.position;
        const end = projectile.position
          .clone()
          .add(projectile.velocity.clone().multiplyScalar(delta));
        const segment = end.clone().sub(start);
        const distance = segment.length();
        let impactPoint: Vector3 | null = null;
        let impactColor = "#ffd166";

        if (distance > 0) {
          raycaster.set(start, segment.normalize());
          raycaster.far = distance + projectileRadius;

          const hit = raycaster
            .intersectObjects(scene.children, true)
            .find((intersection) => !intersection.object.userData.playModeEffect);

          if (hit) {
            impactPoint = hit.point.clone();
            impactColor =
              hit.object instanceof Mesh ? getImpactColor(hit.object) : impactColor;
          }
        }

        if (impactPoint) {
          newExplosions.push({
            age: 0,
            color: impactColor,
            id: nextEffectIdRef.current++,
            position: impactPoint,
            radius: 0.16,
          });
          continue;
        }

        const age = projectile.age + delta;
        if (age >= projectileLifetime) {
          newExplosions.push({
            age: 0,
            color: "#ffd166",
            id: nextEffectIdRef.current++,
            position: end,
            radius: 0.14,
          });
          continue;
        }

        nextProjectiles.push({
          ...projectile,
          age,
          position: end,
        });
      }

      setProjectiles(nextProjectiles);
    }

    if (explosions.length > 0) {
      const nextExplosions = explosions.flatMap<Explosion>((explosion) => {
        const age = explosion.age + delta;
        if (age >= explosionLifetime) {
          return [];
        }

        return [{ ...explosion, age }];
      });

      setExplosions([...nextExplosions, ...newExplosions]);
    } else if (newExplosions.length > 0) {
      setExplosions(newExplosions);
    }
  });

  return (
    <group>
      {projectiles.map((projectile) => (
        <mesh
          key={projectile.id}
          position={projectile.position}
          userData={{ playModeEffect: true }}
        >
          <sphereGeometry args={[projectileRadius, 10, 10]} />
          <meshBasicMaterial color="#ffd166" toneMapped={false} />
        </mesh>
      ))}
      {explosions.map((explosion) => {
        const progress = explosion.age / explosionLifetime;
        const scale = 1 + progress * 3.2;
        const opacity = 1 - progress;

        return (
          <group
            key={explosion.id}
            position={explosion.position}
            scale={[scale, scale, scale]}
            userData={{ playModeEffect: true }}
          >
            <mesh userData={{ playModeEffect: true }}>
              <sphereGeometry args={[explosion.radius, 14, 14]} />
              <meshBasicMaterial
                color={explosion.color}
                toneMapped={false}
                transparent
                opacity={opacity * 0.45}
              />
            </mesh>
            <mesh userData={{ playModeEffect: true }}>
              <torusGeometry args={[explosion.radius * 1.4, explosion.radius * 0.18, 10, 24]} />
              <meshBasicMaterial
                color={explosion.color}
                toneMapped={false}
                transparent
                opacity={opacity}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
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
  playModeActive,
  reducedMotion,
  onPlayModeExit,
}: SceneRigProps) {
  return (
    <>
      <FlightCamera
        introComplete={introComplete}
        playModeActive={playModeActive}
        reducedMotion={reducedMotion}
      />
      <PlayModeController active={playModeActive} onExit={onPlayModeExit} />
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
  playModeActive,
  reducedMotion,
  onPlayModeExit,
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
        onCreated={({ gl }) => {
          gl.domElement.id = "scene-play-canvas";
        }}
      >
        <SceneRig
          introComplete={introComplete}
          playModeActive={playModeActive}
          reducedMotion={reducedMotion}
          onPlayModeExit={onPlayModeExit}
        />
      </Canvas>
      {playModeActive ? (
        <div className="play-reticle" aria-hidden="true">
          <span className="play-reticle-line play-reticle-line-horizontal" />
          <span className="play-reticle-line play-reticle-line-vertical" />
          <span className="play-reticle-dot" />
        </div>
      ) : null}
    </div>
  );
}
