import { lazy, Suspense, useEffect, useState, Component, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  Heart,
  Coins,
  Star,
  Map,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  FileText,
  Mail,
  X,
  Check,
  Flag,
  Sparkles,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PortfolioContent, SocialLinks } from "@/components/portfolio/PortfolioContent";
import { districts, links } from "./data";
import { controls, useGame, xp, type Progress } from "./store";
import { useControls } from "./useControls";
import { OpeningMenu, SoundButton, Tutorial, Completion } from "./GameMenus";
import { unlockAudio } from "./audio";
import { McServPanel } from "./McServDiscovery";
const GameScene = lazy(() => import("./GameScene"));
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <div className="scene-error">
        <h2>Your adventure is still here.</h2>
        <p>3D graphics aren’t available on this device.</p>
        <Button asChild>
          <Link to="/portfolio">
            Open portfolio
            <ArrowRight />
          </Link>
        </Button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function validProgress(value: unknown): value is Progress {
  if (typeof value !== "object" || value === null || !("coins" in value) || !("badges" in value))
    return false;
  return (
    Array.isArray(value.coins) &&
    value.coins.every((v) => Number.isInteger(v) && v >= 0 && v < 42) &&
    Array.isArray(value.badges) &&
    value.badges.every((v) => Number.isInteger(v) && v >= 0 && v < 7)
  );
}
export default function Adventure() {
  useControls();
  const s = useGame();
  const [settings, setSettings] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    try {
      const data: unknown = JSON.parse(localStorage.getItem("nikhil-adventure-v1") ?? "null");
      if (validProgress(data))
        useGame.setState({
          progress: { coins: [...new Set(data.coins)], badges: [...new Set(data.badges)] },
        });
    } catch {
      /* Storage is optional. */
    }
    useGame.setState({ reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches });
    const unsubscribe = useGame.subscribe((state, prev) => {
      if (state.progress !== prev.progress) {
        try {
          localStorage.setItem("nikhil-adventure-v1", JSON.stringify(state.progress));
        } catch {
          /* Private browsing can block storage. */
        }
      }
    });
    return unsubscribe;
  }, []);
  const open = (id: number) => {
    s.discover(id);
    s.setPanel(id);
  };
  return (
    <main className="adventure">
      <header className="app-header">
        <Link to="/" className="brand">
          <span className="brand-monogram">
            n<span>.</span>
          </span>
          <div>
            <strong>Nikhil Pandey</strong>
            <small>THE CAREER ADVENTURE</small>
          </div>
        </Link>
        <div className="header-center">
          <span className="status-dot" />
          Open to opportunities
        </div>
        <nav aria-label="Quick links">
          <Button asChild variant="ghost" className="portfolio-link">
            <Link to="/portfolio">
              <BookOpen />
              Traditional portfolio
            </Link>
          </Button>
          <Button variant="ghost" onClick={() => s.setPanel(6)} className="contact-link">
            <Mail />
            Contact
          </Button>
          <Button asChild className="resume-link">
            <a href={links.resume} target="_blank" rel="noopener noreferrer">
              <FileText />
              Resume
              <ExternalLink size={13} />
            </a>
          </Button>
        </nav>
      </header>
      <section className="game-region" aria-label="Interactive career adventure">
        <div
          className="game-canvas"
          tabIndex={0}
          aria-label="Career world. Use arrow keys to move, Space to jump, E to interact."
        >
          <SceneBoundary>
            <Suspense
              fallback={
                <div className="scene-loading">
                  <Sparkles />
                  <span>Building your adventure…</span>
                </div>
              }
            >
              <GameScene />
            </Suspense>
          </SceneBoundary>
        </div>
        <div className="hud-top">
          <div className="player-hud">
            <div className="avatar-mark">
              NP<span>✦</span>
            </div>
            <div>
              <div className="player-name">
                NIKHIL{" "}
                <span className="hearts" aria-label={`${s.hearts} hearts`}>
                  {[0, 1, 2].map((i) => (
                    <Heart key={i} size={15} fill={i < s.hearts ? "currentColor" : "none"} />
                  ))}
                </span>
              </div>
              <div className="player-level">
                LV. {Math.min(7, 1 + s.progress.badges.length)}
                <div className="xp-track">
                  <progress
                    value={xp(s.progress) % 100 || (s.progress.badges.length ? 100 : 0)}
                    max={100}
                  />
                </div>
                <span>{xp(s.progress)} XP</span>
              </div>
            </div>
          </div>
          <div className="score-pill">
            <Coins />
            <strong>{String(s.progress.coins.length).padStart(2, "0")}</strong>
            <span className="score-divider" />
            <Star />
            <strong>
              {s.progress.badges.length}
              <small> / 7</small>
            </strong>
          </div>
          <div className="world-tools">
            <Button
              variant="secondary"
              size="icon"
              title="World map"
              aria-label="World map"
              onClick={() => useGame.setState({ map: !s.map })}
            >
              <Map />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              title="Pause adventure"
              aria-label="Pause adventure"
              onClick={() => useGame.setState({ paused: !s.paused })}
            >
              <Pause />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              title="Settings"
              aria-label="Settings"
              onClick={() => {
                setSettings(true);
                useGame.setState({ paused: true });
              }}
            >
              <Settings2 />
            </Button>
          </div>
        </div>
        {s.started && (
          <div className="mission-header">
            <span className="chapter-eyebrow">WORLD 0{s.current + 1} / 07</span>
            <strong>{districts[s.current]?.place}</strong>
            <span>
              Checkpoint 0{s.checkpoint + 1} active · {s.keys.length}/3 keys
            </span>
          </div>
        )}
        {s.nearby !== null && s.panel === null && !s.paused && (
          <Button
            className="interaction-prompt"
            variant="secondary"
            onClick={() => open(s.nearby ?? 0)}
          >
            <kbd>E</kbd>
            <span>
              Explore <strong>{districts[s.nearby]?.name}</strong>
            </span>
            <ArrowRight />
          </Button>
        )}
        <div className="game-bottom">
          <div className="location-pill">
            <Flag />
            <div>
              <small>YOU ARE EXPLORING</small>
              <strong>{districts[s.current]?.place}</strong>
            </div>
            <span>0{s.current + 1}</span>
          </div>
          <div className="mission">
            <Star />
            <span>
              {s.progress.badges.length === 7
                ? "Adventure complete. Let’s write the next chapter!"
                : "Seven chapters. One story. Collect every badge."}
            </span>
          </div>
        </div>
        {s.started && (
          <div className="sound-tools">
            <SoundButton />
            <Button
              variant="secondary"
              size="icon"
              aria-label="Restart adventure"
              title="Restart adventure"
              onClick={s.reset}
            >
              <RotateCcw />
            </Button>
          </div>
        )}
        {s.warning && s.started && (
          <div className="bridge-warning" role="status">
            {s.warning}
          </div>
        )}
        <Tutorial />
        <McServPanel />
        <div className="touch-controls">
          <div>
            {touch("left", <ArrowLeft />, "Move left")}
            {touch("right", <ArrowRight />, "Move right")}
          </div>
          <div>
            <Button
              variant="secondary"
              aria-label="Interact"
              onClick={() => s.nearby !== null && open(s.nearby)}
            >
              E
            </Button>
            {touch("jump", <ArrowUp />, "Jump")}
            {touch("sprint", <ChevronRight />, "Sprint")}
          </div>
        </div>
        {(s.paused || s.map) && !settings && (
          <div className="pause-layer">
            <div className="pause-menu">
              <span className="chapter-eyebrow">NIKHIL’S WORLD</span>
              <h2>{s.map ? "The adventure map" : "Take a breath."}</h2>
              {s.map ? (
                <div className="map-list">
                  {districts.map((d) => (
                    <div key={d.id}>
                      <span>0{d.id + 1}</span>
                      <strong>{d.name}</strong>
                      {s.progress.badges.includes(d.id) ? (
                        <Check size={16} />
                      ) : (
                        <span className="unvisited" />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p>Your next discovery is just a few steps away.</p>
              )}
              <Button onClick={() => useGame.setState({ paused: false, map: false })}>
                <Play />
                Back to adventure
              </Button>
              <Button variant="ghost" onClick={s.reset}>
                <RotateCcw />
                New adventure
              </Button>
            </div>
          </div>
        )}
        <OpeningMenu
          settings={() => {
            setSettings(true);
            useGame.setState({ paused: true });
          }}
        />
        <Completion />
      </section>
      <section className="journey-strip" aria-label="Portfolio chapters">
        <div className="journey-title">
          <span>THE JOURNEY</span>
          <strong>
            Your next discovery
            <ArrowRight />
          </strong>
        </div>
        <div className="chapter-stops">
          {districts.map((d) => (
            <Button
              key={d.id}
              variant="ghost"
              className={`chapter-stop ${s.current === d.id ? "current" : ""} ${s.progress.badges.includes(d.id) ? "visited" : ""}`}
              onClick={() => s.setPanel(d.id)}
              aria-label={`Read ${d.name}`}
            >
              <span className="stop-circle">
                {s.progress.badges.includes(d.id) ? <Check size={13} /> : `0${d.id + 1}`}
              </span>
              <span>{d.id === 6 ? "Contact" : d.name}</span>
            </Button>
          ))}
        </div>
        <div className="badges-summary">
          <Star />
          <strong>
            {s.progress.badges.length}
            <small>/7 badges</small>
          </strong>
        </div>
      </section>
      <footer className="app-footer">
        <div className="control-guide">
          <span>
            <kbd>A</kbd>
            <kbd>D</kbd> Move
          </span>
          <span>
            <kbd>SPACE</kbd> Jump
          </span>
          <span>
            <kbd>SHIFT</kbd> Sprint
          </span>
          <span>
            <kbd>E</kbd> Interact
          </span>
          <span>
            <kbd>ESC</kbd> Pause
          </span>
        </div>
        <Button className="mobile-guide" variant="ghost" onClick={() => setHelp(true)}>
          Controls
        </Button>
        <span className="footer-credit">
          A world of work. A little bit of play.<span>✦</span>
        </span>
        <SocialLinks />
      </footer>
      <Dialog
        open={s.panel !== null}
        onOpenChange={(open) => {
          if (!open) s.setPanel(null);
        }}
      >
        <DialogContent
          onEscapeKeyDown={(event) => event.stopPropagation()}
          className="portfolio-dialog"
        >
          {s.panel !== null && (
            <>
              <div className="panel-eyebrow">
                CHAPTER 0{s.panel + 1} <span>— NIKHIL PANDEY</span>
              </div>
              <DialogTitle>{districts[s.panel]?.name}</DialogTitle>
              <DialogDescription>{districts[s.panel]?.place}</DialogDescription>
              <PortfolioContent id={s.panel} />
              <Button variant="secondary" onClick={() => s.setPanel(null)} className="return-game">
                <ArrowLeft />
                Return to adventure
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={settings}
        onOpenChange={(v) => {
          setSettings(v);
          if (!v) useGame.setState({ paused: false });
        }}
      >
        <DialogContent onEscapeKeyDown={(event) => event.stopPropagation()}>
          <DialogTitle>Make yourself comfortable.</DialogTitle>
          <DialogDescription>Adventure settings</DialogDescription>
          <label className="setting-row">
            Low graphics
            <input
              type="checkbox"
              checked={s.low}
              onChange={(e) => useGame.setState({ low: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            Reduced camera motion
            <input
              type="checkbox"
              checked={s.reduced}
              onChange={(e) => useGame.setState({ reduced: e.target.checked })}
            />
          </label>
          <Button
            variant="outline"
            onClick={() => {
              s.reset();
              setSettings(false);
            }}
          >
            <RotateCcw />
            Reset progress
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent onEscapeKeyDown={(event) => event.stopPropagation()}>
          <DialogTitle>Adventure controls</DialogTitle>
          <DialogDescription>
            Use the on-screen arrows to move and jump. E opens a nearby landmark. Double chevron
            sprints. On a keyboard: A/D or arrows to move, Space to jump, Shift to sprint, E to
            interact and Escape to pause.
          </DialogDescription>
        </DialogContent>
      </Dialog>
    </main>
  );
}
function touch(key: keyof typeof controls, icon: ReactNode, label: string) {
  return (
    <Button
      variant="secondary"
      aria-label={label}
      onPointerDown={(e) => {
        unlockAudio();
        e.currentTarget.setPointerCapture(e.pointerId);
        if (key === "jump") controls.jumpPressed = true;
        controls[key] = true;
      }}
      onPointerUp={() => {
        controls[key] = false;
      }}
      onPointerCancel={() => {
        controls[key] = false;
      }}
    >
      {icon}
    </Button>
  );
}
