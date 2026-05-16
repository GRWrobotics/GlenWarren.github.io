import { useEffect, useState } from "react";
import CyberScene from "./components/CyberScene";
import IntroOverlay from "./components/IntroOverlay";
import PortfolioSections from "./components/PortfolioSections";

function usePrefersReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(query.matches);

    updatePreference();
    query.addEventListener("change", updatePreference);

    return () => query.removeEventListener("change", updatePreference);
  }, []);

  return reducedMotion;
}

function useSupportsPlayMode() {
  const [supportsPlayMode, setSupportsPlayMode] = useState(false);

  useEffect(() => {
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const finePointer = window.matchMedia("(pointer: fine)");
    const updateSupport = () =>
      setSupportsPlayMode(finePointer.matches && !coarsePointer.matches);

    updateSupport();
    finePointer.addEventListener("change", updateSupport);
    coarsePointer.addEventListener("change", updateSupport);

    return () => {
      finePointer.removeEventListener("change", updateSupport);
      coarsePointer.removeEventListener("change", updateSupport);
    };
  }, []);

  return supportsPlayMode;
}

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const supportsPlayMode = useSupportsPlayMode();
  const [introComplete, setIntroComplete] = useState(reducedMotion);
  const [playModeActive, setPlayModeActive] = useState(false);

  const playModeEnabled = introComplete && supportsPlayMode;

  useEffect(() => {
    if (reducedMotion) {
      setIntroComplete(true);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (!supportsPlayMode && playModeActive) {
      setPlayModeActive(false);
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    }
  }, [playModeActive, supportsPlayMode]);

  const enterPlayMode = () => {
    if (!playModeEnabled) {
      return;
    }

    setPlayModeActive(true);
    const canvas = document.getElementById("scene-play-canvas");
    if (canvas instanceof HTMLCanvasElement) {
      canvas.requestPointerLock();
    }
  };

  const exitPlayMode = () => {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    setPlayModeActive(false);
  };

  return (
    <div className={`site-shell ${playModeActive ? "is-play-mode" : ""}`}>
      <CyberScene
        introComplete={introComplete}
        playModeActive={playModeActive}
        reducedMotion={reducedMotion}
        onPlayModeExit={exitPlayMode}
      />
      <PortfolioSections
        introComplete={introComplete}
        playModeActive={playModeActive}
        playModeEnabled={playModeEnabled}
        onEnterPlayMode={enterPlayMode}
        onExitPlayMode={exitPlayMode}
      />
      {!introComplete && (
        <IntroOverlay onComplete={() => setIntroComplete(true)} />
      )}
    </div>
  );
}
