import { useEffect, useMemo } from "react";
import type { Quaternion } from "three";
import { AdditiveBlending, DoubleSide } from "three";
import {
  createDisplayTexture,
  isVideoTexture,
  resolveDisplayOptions,
  type DisplayMedia,
} from "./worldDisplayService";

type Vector3Tuple = [number, number, number];

export type WorldDisplayProps = {
  position?: Vector3Tuple;
  rotation?: Vector3Tuple;
  quaternion?: Quaternion;
  scale?: number | Vector3Tuple;
  accent?: string;
  media?: DisplayMedia;
};

export default function WorldDisplay({
  position = [0, 0, 0],
  rotation,
  quaternion,
  scale = 1,
  accent,
  media,
}: WorldDisplayProps) {
  const resolvedOptions = useMemo(
    () => resolveDisplayOptions({ accent, media }),
    [accent, media],
  );
  const displayTexture = useMemo(
    () => (resolvedOptions.media ? createDisplayTexture(resolvedOptions.media) : null),
    [resolvedOptions],
  );

  useEffect(() => {
    if (!displayTexture) {
      return;
    }

    if (isVideoTexture(displayTexture)) {
      const video = displayTexture.image as HTMLVideoElement;
      if (video.autoplay) {
        void video.play().catch(() => {
          // Ignore autoplay failures; muted playback should still succeed in most environments.
        });
      }
    }

    return () => {
      if (isVideoTexture(displayTexture)) {
        const video = displayTexture.image as HTMLVideoElement;
        video.pause();
        video.removeAttribute("src");
        video.load();
      }

      displayTexture.dispose();
    };
  }, [displayTexture]);

  return (
    <group
      position={position}
      rotation={quaternion ? undefined : rotation}
      quaternion={quaternion}
      scale={scale}
    >
      <group position={[0, 0.36, 0]}>
        <mesh position={[0, 0.58, 0]}>
          <boxGeometry args={[1.72, 0.96, 0.035]} />
          <meshBasicMaterial
            color="#08141f"
            transparent
            opacity={0.72}
            side={DoubleSide}
          />
        </mesh>

        <mesh position={[0, 0.58, 0.021]}>
          {displayTexture ? (
            <planeGeometry args={[1.46, 0.68]} />
          ) : (
            <planeGeometry args={[1.46, 0.68]} />
          )}
          <meshBasicMaterial
            color={displayTexture ? "#ffffff" : resolvedOptions.accent}
            map={displayTexture ?? undefined}
            transparent
            opacity={displayTexture ? 0.96 : 0.18}
            blending={displayTexture ? undefined : AdditiveBlending}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>

        {!displayTexture ? (
          <mesh position={[0, 0.58, 0.024]}>
            <planeGeometry args={[1.18, 0.5]} />
            <meshBasicMaterial
              color={resolvedOptions.accent}
              transparent
              opacity={0.12}
              blending={AdditiveBlending}
              toneMapped={false}
              side={DoubleSide}
            />
          </mesh>
        ) : null}

        <mesh position={[-0.68, 0.98, 0.045]}>
          <boxGeometry args={[0.22, 0.025, 0.025]} />
          <meshBasicMaterial color={resolvedOptions.accent} toneMapped={false} />
        </mesh>
        <mesh position={[-0.36, 0.98, 0.045]}>
          <boxGeometry args={[0.28, 0.025, 0.025]} />
          <meshBasicMaterial color={resolvedOptions.accent} transparent opacity={0.7} />
        </mesh>
        <mesh position={[0.2, 0.55, 0.045]}>
          <boxGeometry args={[0.88, 0.035, 0.025]} />
          <meshBasicMaterial color={resolvedOptions.accent} transparent opacity={0.78} />
        </mesh>
        <mesh position={[0.08, 0.38, 0.045]}>
          <boxGeometry args={[1.12, 0.026, 0.025]} />
          <meshBasicMaterial color={resolvedOptions.accent} transparent opacity={0.52} />
        </mesh>
        <mesh position={[-0.18, 0.22, 0.045]}>
          <boxGeometry args={[0.62, 0.024, 0.025]} />
          <meshBasicMaterial color={resolvedOptions.accent} transparent opacity={0.62} />
        </mesh>
      </group>
    </group>
  );
}
