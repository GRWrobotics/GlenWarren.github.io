import { useEffect, useState } from "react";

type IntroOverlayProps = {
  onComplete: () => void;
};

export default function IntroOverlay({ onComplete }: IntroOverlayProps) {
  const [unfolding, setUnfolding] = useState(false);

  useEffect(() => {
    const unfoldTimer = window.setTimeout(() => setUnfolding(true), 900);
    const completeTimer = window.setTimeout(onComplete, 2850);

    return () => {
      window.clearTimeout(unfoldTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`intro-overlay ${unfolding ? "is-unfolding" : ""}`}
      aria-label="Opening Glen Warren portfolio animation"
    >
      <div className="intro-panel intro-panel-top-left" />
      <div className="intro-panel intro-panel-top-right" />
      <div className="intro-panel intro-panel-bottom-left" />
      <div className="intro-panel intro-panel-bottom-right" />
      <div className="intro-title-lockup">
        <p>Initializing portfolio flight</p>
        <h1>Glen Warren</h1>
        <button type="button" onClick={onComplete}>
          Enter
        </button>
      </div>
    </div>
  );
}
