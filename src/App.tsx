import { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Save,
  Maximize2,
  Sun,
  Moon,
  CloudRain,
  Hand,
  Heart,
  Zap,
} from 'lucide-react';
import { OggyGameEngine } from './game/engine';
import {
  GameMode,
  GameSettings,
  HudSnapshot,
  MenuPanel,
  PlayableCharacter,
  SavedGameState,
} from './game/types';
import { loadSavedGame, loadSettings, saveSettings } from './game/storage';
import { MainMenu } from './components/MainMenu';
import { SettingsModal } from './components/SettingsModal';
import { PauseMenu } from './components/PauseMenu';
import { MobileControls } from './components/MobileControls';
import { MiniRadar } from './components/MiniRadar';
import { IntroSplash } from './components/IntroSplash';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<OggyGameEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedGame, setSavedGame] = useState<SavedGameState | null>(() => loadSavedGame());
  const [mode, setMode] = useState<GameMode>('menu');
  const [panel, setPanel] = useState<MenuPanel>('none');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [menuChar, setMenuChar] = useState<PlayableCharacter>(() => {
    const s = loadSavedGame();
    return s?.activeCharacter === 'jack' && s?.jackUnlocked ? 'jack' : 'oggy';
  });

  useEffect(() => {
    const checkTouch = () => {
      setIsTouchDevice(
        'ontouchstart' in window ||
          navigator.maxTouchPoints > 0 ||
          window.innerWidth <= 920
      );
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Mount Three.js engine once cleanly into isolated container
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new OggyGameEngine(el, settings, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape / P key toggles pause during play if settings modal isn't open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (panel !== 'none' && e.code === 'Escape') {
          setPanel('none');
        } else if (mode === 'playing') {
          engineRef.current?.pauseGame();
          setSavedGame(loadSavedGame());
          setMode('paused');
        } else if (mode === 'paused' && panel === 'none') {
          engineRef.current?.resumeGame();
          setMode('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, panel]);

  const handleSettingsChange = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.applySettings(next);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in sandboxed iframes
    }
  };

  const handlePlay = () => {
    engineRef.current?.startNewGame();
    setMode('playing');
    setPanel('none');
  };

  const handleContinue = () => {
    engineRef.current?.continueGame();
    setMode('playing');
    setPanel('none');
  };

  const handlePause = () => {
    engineRef.current?.pauseGame();
    setSavedGame(loadSavedGame());
    setMode('paused');
  };

  const handleResume = () => {
    engineRef.current?.resumeGame();
    setPanel('none');
    setMode('playing');
  };

  const handleSave = () => {
    engineRef.current?.saveNow(false);
    setSavedGame(loadSavedGame());
  };

  const handleReturnToMenu = () => {
    engineRef.current?.returnToMenu();
    const s = loadSavedGame();
    setSavedGame(s);
    if (s?.activeCharacter === 'jack' && s?.jackUnlocked) setMenuChar('jack');
    else setMenuChar('oggy');
    setPanel('none');
    setMode('menu');
  };

  const handleSelectCharacter = (char: PlayableCharacter) => {
    setMenuChar(char);
    engineRef.current?.selectCharacter(char);
  };

  const showTouch =
    mode === 'playing' &&
    (settings.showTouchControls === 'always' ||
      (settings.showTouchControls === 'auto' && isTouchDevice));

  const formatTime = (h: number) => {
    const hrs = Math.floor(h) % 24;
    const mins = Math.floor((h - Math.floor(h)) * 60);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050806]">
      {/* Isolated Full-Viewport WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* WebGL Context Lost Notice */}
      {hud?.webglLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#050806]/95 p-6 text-center">
          <div className="max-w-sm rounded-lg border border-[#39ff14]/50 bg-[#0b120e] p-6">
            <h2 className="font-display text-xl font-bold text-[#39ff14]">Graphics Context Interrupted</h2>
            <p className="mt-2 text-sm text-neutral-300">
              Your device temporarily paused 3D rendering. Wait a moment or reload to continue playing.
            </p>
          </div>
        </div>
      )}

      {/* AZHAN GAMES Startup Splash */}
      {showSplash && <IntroSplash onDone={() => setShowSplash(false)} />}

      {/* Smooth Sleep Fade Overlay */}
      {hud?.isSleeping && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#040705]/92 transition-opacity duration-500">
          <div className="text-center">
            <p className="font-display text-2xl font-bold tracking-widest text-[#39ff14]">ZZZ...</p>
            <p className="mt-1 text-xs text-neutral-300">Resting until morning</p>
          </div>
        </div>
      )}

      {/* MAIN MENU OVERLAY */}
      {mode === 'menu' && (
        <MainMenu
          savedGame={savedGame}
          activeCharacter={hud?.activeCharacter ?? menuChar}
          jackUnlocked={Boolean(hud?.jackUnlocked || savedGame?.jackUnlocked)}
          onSelectCharacter={handleSelectCharacter}
          onPlay={handlePlay}
          onContinue={handleContinue}
          onOpenPanel={setPanel}
        />
      )}

      {/* ACTIVE GAMEPLAY HUD */}
      {mode === 'playing' && hud && (
        <>
          {/* 3D-Projected Cartoon Combat Popups */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {hud.popups.map((p) => (
              <div
                key={p.id}
                className="font-display absolute whitespace-nowrap text-lg font-extrabold tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
                style={{
                  left: `${p.screenX}%`,
                  top: `${p.screenY}%`,
                  color: p.color,
                  opacity: p.opacity,
                  transform: `translate(-50%, -50%) scale(${p.scale})`,
                }}
              >
                {p.text}
              </div>
            ))}
          </div>

          {/* TOP HUD BAR (Lean, non-occluding, black & neon green) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
            {/* Top-Left: Oggy Vitals + Location */}
            <div className="flex flex-col gap-1.5 rounded-md border border-[#39ff14]/30 bg-[#070d0a]/82 px-3 py-2">
              <div className="flex items-center gap-2">
                <Heart className="h-3.5 w-3.5 shrink-0 text-[#39ff14]" />
                <div className="h-2.5 w-24 overflow-hidden rounded-full bg-neutral-800 sm:w-32">
                  <div
                    className="h-full bg-[#39ff14] transition-all duration-150"
                    style={{ width: `${(hud.health / hud.maxHealth) * 100}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] font-bold text-white">{hud.health}</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <div className="h-2 w-24 overflow-hidden rounded-full bg-neutral-800 sm:w-32">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-150"
                    style={{ width: `${(hud.energy / hud.maxEnergy) * 100}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-neutral-300">{hud.energy}</span>
              </div>
              <div className="pt-0.5 text-[11px] leading-tight text-neutral-200">
                <span className="font-semibold text-white">{hud.currentArea}</span>
                <span className="mx-1.5 text-neutral-500">·</span>
                <span className="text-[#39ff14]">{hud.currentFloor}</span>
              </div>
            </div>

            {/* Top-Center: Event / Discovery Toast */}
            {hud.toast && (
              <div
                className="hidden max-w-xs rounded-md border bg-[#070d0a]/92 px-4 py-2 text-center shadow-lg sm:block"
                style={{ borderColor: hud.toast.accent }}
              >
                <div className="font-display text-sm font-bold tracking-wide" style={{ color: hud.toast.accent }}>
                  {hud.toast.text}
                </div>
                {hud.toast.sub && (
                  <div className="text-[11px] text-neutral-300">{hud.toast.sub}</div>
                )}
              </div>
            )}

            {/* Top-Right: Score + Radar + Action buttons */}
            <div className="flex flex-col items-end gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5 rounded-md border border-[#39ff14]/30 bg-[#070d0a]/82 px-2.5 py-1.5">
                <span className="hidden items-center gap-1 font-mono text-[11px] text-neutral-200 sm:flex">
                  {hud.isRaining ? (
                    <CloudRain className="h-3.5 w-3.5 text-cyan-300" />
                  ) : hud.timeOfDay > 6.5 && hud.timeOfDay < 19 ? (
                    <Sun className="h-3.5 w-3.5 text-amber-300" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-indigo-300" />
                  )}
                  {formatTime(hud.timeOfDay)}
                </span>
                <span className="hidden text-neutral-600 sm:inline">|</span>
                <span className="font-mono text-xs font-bold text-[#39ff14]">{hud.score}</span>
                <span className="hidden text-neutral-600 sm:inline">·</span>
                <span className="hidden font-mono text-[11px] text-neutral-200 sm:inline">
                  {hud.knockouts} KO
                </span>
                <button
                  type="button"
                  onClick={handleSave}
                  aria-label="Save Game"
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded border border-neutral-700 bg-[#0e1612] text-neutral-200 hover:border-[#39ff14] hover:text-[#39ff14]"
                >
                  <Save className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Fullscreen"
                  className="hidden h-8 w-8 items-center justify-center rounded border border-neutral-700 bg-[#0e1612] text-neutral-200 hover:border-[#39ff14] hover:text-[#39ff14] sm:flex"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handlePause}
                  aria-label="Pause"
                  className="flex h-8 w-8 items-center justify-center rounded border border-[#39ff14]/60 bg-[#102016] text-[#39ff14] hover:bg-[#39ff14] hover:text-[#050806]"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
              </div>

              {settings.showMinimap && (
                <div className="hidden sm:block">
                  <MiniRadar data={hud.minimap} />
                </div>
              )}
            </div>
          </div>

          {/* Mobile Toast */}
          {hud.toast && (
            <div className="pointer-events-none absolute inset-x-0 top-22 z-20 flex justify-center sm:hidden">
              <div
                className="rounded border bg-[#070d0a]/92 px-3 py-1.5 text-center"
                style={{ borderColor: hud.toast.accent }}
              >
                <div className="font-display text-xs font-bold" style={{ color: hud.toast.accent }}>
                  {hud.toast.text}
                </div>
              </div>
            </div>
          )}

          {/* Cockroach Status Strip (quiet compact text along bottom center) */}
          {!showTouch && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-md border border-white/10 bg-[#070d0a]/80 px-4 py-1.5 text-xs text-neutral-200">
              {hud.roaches.map((r) => (
                <span key={r.id} className="whitespace-nowrap font-mono">
                  <span style={{ color: r.color }} className="font-bold">{r.name}</span>{' '}
                  <span className="text-neutral-400">{r.state === 'stunned' ? 'dizzy' : `${r.distance}m`}</span>
                </span>
              ))}
              <span aria-hidden="true" className="text-neutral-600">|</span>
              <span className="hidden whitespace-nowrap text-[11px] text-neutral-300 lg:inline">
                WASD Move · Drag Look · F Hit · Q Dodge · E Use / Open · Space Jump
              </span>
            </div>
          )}

          {/* Driving Speedometer Badge */}
          {hud.isDriving && (
            <div className="pointer-events-none absolute bottom-28 left-1/2 z-20 -translate-x-1/2 rounded-md border border-[#39ff14]/60 bg-[#070d0a]/88 px-4 py-1 text-center sm:bottom-24">
              <span className="font-mono text-lg font-extrabold text-[#39ff14]">{hud.carSpeed}</span>
              <span className="ml-1 font-mono text-[10px] text-neutral-300">KM/H</span>
            </div>
          )}

          {/* Context-Sensitive Interaction Prompt */}
          {hud.interactPrompt && (
            <div className="pointer-events-auto absolute bottom-20 left-1/2 z-20 -translate-x-1/2 sm:bottom-14">
              <button
                type="button"
                onClick={() => engineRef.current?.triggerInteract()}
                className="flex min-h-[42px] items-center gap-2 rounded-md border border-[#39ff14] bg-[#08130c]/94 px-4 py-2 font-display text-sm font-bold tracking-wide text-[#39ff14] shadow-[0_0_16px_rgba(57,255,20,0.45)] active:scale-95"
              >
                <Hand className="h-4 w-4" />
                <span>{hud.interactPrompt}</span>
                {!showTouch && (
                  <span className="ml-1 rounded bg-[#39ff14]/20 px-1.5 py-0.5 font-mono text-[10px]">E</span>
                )}
              </button>
            </div>
          )}

          {/* Mobile Touch Controls */}
          <MobileControls
            visible={showTouch}
            isRunning={hud.isRunning}
            isDriving={hud.isDriving}
            interactPrompt={hud.interactPrompt}
            attackCooldown={hud.attackCooldown}
            dodgeCooldown={hud.dodgeCooldown}
            onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
            onJump={() => engineRef.current?.triggerJump()}
            onAttack={() => engineRef.current?.triggerAttack()}
            onDodge={() => engineRef.current?.triggerDodge()}
            onInteract={() => engineRef.current?.triggerInteract()}
            onRunToggle={() => engineRef.current?.toggleRun()}
          />
        </>
      )}

      {/* PAUSE MENU OVERLAY */}
      {mode === 'paused' && (
        <PauseMenu
          currentArea={hud?.currentArea ?? 'Oggy Villa'}
          discoveredCount={hud?.discoveredCount ?? 1}
          totalAreas={hud?.totalAreas ?? 26}
          score={hud?.score ?? 0}
          knockouts={hud?.knockouts ?? 0}
          isFullscreen={isFullscreen}
          activeCharacter={hud?.activeCharacter ?? menuChar}
          jackUnlocked={Boolean(hud?.jackUnlocked || savedGame?.jackUnlocked)}
          missions={
            hud?.missions ?? [
              { id: 'explorer', title: 'Explore 3 Areas', progress: 1, goal: 3, done: false },
              { id: 'defender', title: 'Knock Out 3 Roaches', progress: 0, goal: 3, done: false },
              { id: 'driver', title: "Drive Oggy's Red Car", progress: 0, goal: 1, done: false },
            ]
          }
          onSelectCharacter={handleSelectCharacter}
          onResume={handleResume}
          onSave={handleSave}
          onNewGame={handlePlay}
          onOpenPanel={setPanel}
          onToggleFullscreen={toggleFullscreen}
          onReturnToMenu={handleReturnToMenu}
          onWarp={(target) => {
            engineRef.current?.teleportQuick(target);
            setMode('playing');
          }}
        />
      )}

      {/* SETTINGS / GRAPHICS / SOUND / ABOUT MODAL */}
      <SettingsModal
        panel={panel}
        settings={settings}
        isFullscreen={isFullscreen}
        onChange={handleSettingsChange}
        onClose={() => setPanel('none')}
        onToggleFullscreen={toggleFullscreen}
        onSwitchPanel={setPanel}
      />
    </div>
  );
}
