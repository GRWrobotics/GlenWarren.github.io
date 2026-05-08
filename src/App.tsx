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

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const [introComplete, setIntroComplete] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setIntroComplete(true);
    }
  }, [reducedMotion]);

  return (
    <div className="site-shell">
      <CyberScene introComplete={introComplete} reducedMotion={reducedMotion} />
      <PortfolioSections introComplete={introComplete} />
      {!introComplete && (
        <IntroOverlay onComplete={() => setIntroComplete(true)} />
      )}
    </div>
  );
}
