import { Play, Save, RotateCcw, Settings, Monitor, Volume2, Maximize2, Home, Compass, CheckCircle2, Lock, Target } from 'lucide-react';
import { MenuPanel, MissionItem, PlayableCharacter } from '../game/types';

interface PauseMenuProps {
  currentArea: string;
  discoveredCount: number;
  totalAreas: number;
  score: number;
  knockouts: number;
  isFullscreen: boolean;
  activeCharacter: PlayableCharacter;
  jackUnlocked: boolean;
  missions: MissionItem[];
  onSelectCharacter: (char: PlayableCharacter) => void;
  onResume: () => void;
  onSave: () => void;
  onNewGame: () => void;
  onOpenPanel: (panel: MenuPanel) => void;
  onToggleFullscreen: () => void;
  onReturnToMenu: () => void;
  onWarp: (target: 'living' | 'pool' | 'infinite' | 'rooftop' | 'bunker' | 'park') => void;
}

export function PauseMenu({
  currentArea,
  discoveredCount,
  totalAreas,
  score,
  knockouts,
  isFullscreen,
  activeCharacter,
  jackUnlocked,
  missions,
  onSelectCharacter,
  onResume,
  onSave,
  onNewGame,
  onOpenPanel,
  onToggleFullscreen,
  onReturnToMenu,
  onWarp,
}: PauseMenuProps) {
  const warps: Array<{ id: 'living' | 'pool' | 'infinite' | 'rooftop' | 'bunker' | 'park'; label: string }> = [
    { id: 'living', label: 'Living Room' },
    { id: 'pool', label: 'Pool & Garden' },
    { id: 'rooftop', label: 'Rooftop' },
    { id: 'infinite', label: 'Space Corridor' },
    { id: 'bunker', label: 'Secret Bunker' },
    { id: 'park', label: 'Town Park' },
  ];

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-[#040705]/78 p-4">
      <div className="w-full max-w-md rounded-lg border border-[#39ff14]/50 bg-[#0a100c] p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-neutral-800 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wider text-[#39ff14]">PAUSED</h2>
            <p className="mt-0.5 text-xs text-neutral-300">
              {currentArea} · {discoveredCount}/{totalAreas} Areas · {score} pts · {knockouts} KOs
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded bg-[#39ff14] font-display text-base font-bold tracking-wider text-[#050806] hover:bg-[#57ff38]"
          >
            <Play className="h-4 w-4 fill-[#050806]" />
            <span>RESUME</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSave}
              className="flex min-h-[42px] items-center justify-center gap-2 rounded border border-[#39ff14]/50 bg-[#101c14] text-sm font-semibold text-[#39ff14] hover:bg-[#17281c]"
            >
              <Save className="h-4 w-4" />
              <span>Save Game</span>
            </button>
            <button
              type="button"
              onClick={onNewGame}
              className="flex min-h-[42px] items-center justify-center gap-2 rounded border border-neutral-700 bg-[#121915] text-sm font-semibold text-neutral-200 hover:border-amber-400 hover:text-amber-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>New Game</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenPanel('settings')}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded border border-neutral-700 bg-[#111914] text-xs font-semibold text-neutral-200 hover:border-[#39ff14]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPanel('graphics')}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded border border-neutral-700 bg-[#111914] text-xs font-semibold text-neutral-200 hover:border-[#39ff14]"
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Graphics</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPanel('sound')}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded border border-neutral-700 bg-[#111914] text-xs font-semibold text-neutral-200 hover:border-[#39ff14]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Sound</span>
            </button>
          </div>

          {/* Missions to Unlock Jack & Character Switch */}
          <div className="mt-1.5 border-t border-neutral-800 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-neutral-300">
                <Target className="h-3.5 w-3.5 text-[#39ff14]" />
                <span>Missions {jackUnlocked ? '· Jack Unlocked!' : '→ Unlock Jack'}</span>
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {missions.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded border border-neutral-800/90 bg-[#0d1410] px-2.5 py-1 text-[11px]"
                >
                  <span className={`flex items-center gap-1.5 ${m.done ? 'text-[#39ff14]' : 'text-neutral-200'}`}>
                    <CheckCircle2 className={`h-3.5 w-3.5 ${m.done ? 'text-[#39ff14]' : 'text-neutral-600'}`} />
                    {m.title}
                  </span>
                  <span className="font-mono text-[10px] text-neutral-400">
                    {m.progress}/{m.goal}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSelectCharacter('oggy')}
                className={`min-h-[34px] rounded border text-xs font-bold tracking-wider ${
                  activeCharacter === 'oggy'
                    ? 'border-[#39ff14] bg-[#16341f] text-[#39ff14]'
                    : 'border-neutral-700 bg-[#0f1612] text-neutral-300'
                }`}
              >
                OGGY
              </button>
              <button
                type="button"
                onClick={() => onSelectCharacter('jack')}
                disabled={!jackUnlocked}
                className={`flex min-h-[34px] items-center justify-center gap-1 rounded border text-xs font-bold tracking-wider ${
                  activeCharacter === 'jack' && jackUnlocked
                    ? 'border-[#9de665] bg-[#1f3416] text-[#9de665]'
                    : jackUnlocked
                    ? 'border-neutral-700 bg-[#0f1612] text-neutral-200 hover:border-[#9de665]'
                    : 'cursor-not-allowed border-neutral-800 bg-[#0a0f0c] text-neutral-500'
                }`}
              >
                {!jackUnlocked && <Lock className="h-3 w-3" />}
                JACK
              </button>
            </div>
          </div>

          {/* Free-roam Fast Travel across the world */}
          <div className="mt-2 border-t border-neutral-800 pt-2.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-neutral-400">
              <Compass className="h-3.5 w-3.5 text-[#39ff14]" />
              <span>Quick Warp</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {warps.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onWarp(w.id)}
                  className="min-h-[36px] rounded border border-neutral-800 bg-[#0e1511] px-2 text-[11px] font-medium text-neutral-200 hover:border-[#39ff14]/70 hover:text-[#39ff14]"
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-1 grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded border border-neutral-700 bg-[#111914] text-xs font-semibold text-neutral-200 hover:border-[#39ff14]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            </button>
            <button
              type="button"
              onClick={onReturnToMenu}
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded border border-neutral-700 bg-[#111914] text-xs font-semibold text-neutral-200 hover:border-red-400 hover:text-red-300"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
