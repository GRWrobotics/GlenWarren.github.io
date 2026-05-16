import type { CSSProperties } from "react";
import { ArrowDown, ExternalLink } from "lucide-react";
import { experience, profileLinks, projects, skills } from "../data/portfolio";

type PortfolioSectionsProps = {
  introComplete: boolean;
  playModeActive: boolean;
  playModeEnabled: boolean;
  onEnterPlayMode: () => void;
  onExitPlayMode: () => void;
};

export default function PortfolioSections({
  introComplete,
  playModeActive,
  playModeEnabled,
  onEnterPlayMode,
  onExitPlayMode,
}: PortfolioSectionsProps) {
  return (
    <main
      className={`portfolio-content ${introComplete ? "is-revealed" : ""}`}
      aria-live="polite"
    >
      <header className="top-nav" aria-label="Portfolio navigation">
        <a className="brand-mark" href="#home" aria-label="Glen Warren home">
          GW
        </a>
        <nav>
          <a href="#projects">Projects</a>
          <a href="#experience">Experience</a>
          <a href="#links">Links</a>
        </nav>
      </header>

      <section className="hero-section" id="home" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="section-kicker">Interactive portfolio</p>
          <h1 id="hero-title">Glen Warren</h1>
          <p>
            Software builder focused on immersive interfaces, simulations, and
            project systems that turn complicated ideas into crisp experiences.
          </p>
          <div className="hero-actions">
            {playModeEnabled ? (
              <button
                className="play-mode-button"
                type="button"
                onClick={playModeActive ? onExitPlayMode : onEnterPlayMode}
              >
                {playModeActive ? "Exit Play Mode" : "Enter Play Mode"}
              </button>
            ) : null}
            <a className="scroll-cue" href="#projects">
              <ArrowDown size={18} aria-hidden="true" />
              Explore work
            </a>
          </div>
        </div>
      </section>

      {playModeActive ? (
        <div className="play-hud" role="status" aria-live="polite">
          <p>Play mode active. Click to fire and press Esc to release the cursor.</p>
          <button type="button" onClick={onExitPlayMode}>
            Exit Play Mode
          </button>
        </div>
      ) : null}

      <section
        className="content-band"
        id="projects"
        aria-labelledby="projects-title"
      >
        <div className="section-heading">
          <p className="section-kicker">Personal projects</p>
          <h2 id="projects-title">Surface displays from the orbital loop</h2>
        </div>
        <div className="project-grid">
          {projects.map((project) => (
            <article className="project-card" key={project.title}>
              <div
                className="project-media"
                style={{ "--accent": project.accent } as CSSProperties}
                aria-label={`${project.mediaKind} placeholder for ${project.title}`}
              >
                <span>{project.mediaKind}</span>
                <div className="media-scanline" />
              </div>
              <div>
                <p>{project.tag}</p>
                <h3>{project.title}</h3>
                <span>{project.description}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        className="content-band two-column"
        id="experience"
        aria-labelledby="experience-title"
      >
        <div className="section-heading">
          <p className="section-kicker">Work experience and skills</p>
          <h2 id="experience-title">Engineering range for real products</h2>
        </div>
        <div className="experience-stack">
          {experience.map((item) => (
            <article className="experience-item" key={item.title}>
              <div>
                <p>{item.timeframe}</p>
                <h3>{item.title}</h3>
              </div>
              <strong>{item.organization}</strong>
              <span>{item.summary}</span>
            </article>
          ))}
        </div>
        <div className="skill-grid" aria-label="Skills">
          {skills.map(({ label, icon: Icon }) => (
            <div className="skill-pill" key={label}>
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="content-band links-band" id="links">
        <div className="section-heading">
          <p className="section-kicker">Launch links</p>
          <h2>GitHub, LinkedIn, and resume</h2>
        </div>
        <div className="link-grid">
          {profileLinks.map(({ label, href, icon: Icon }) => (
            <a href={href} key={label} target="_blank" rel="noreferrer">
              <Icon size={22} aria-hidden="true" />
              <span>{label}</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
