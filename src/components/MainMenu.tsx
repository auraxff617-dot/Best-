import { Play, RotateCcw, Settings, Monitor, Volume2, Info, Lock } from 'lucide-react';
import {
  MenuPanel,
  PlayableCharacter,
  SavedGameState,
  TOTAL_DISCOVERABLE_AREAS,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  savedGame: SavedGameState | null;
  activeCharacter: PlayableCharacter;
  jackUnlocked: boolean;
  onSelectCharacter: (char: PlayableCharacter) => void;
  onPlay: () => void;
  onContinue: () => void;
  onOpenPanel: (panel: MenuPanel) => void;
}

export function MainMenu({
  savedGame,
  activeCharacter,
  jackUnlocked,
  onSelectCharacter,
  onPlay,
  onContinue,
  onOpenPanel,
}: MainMenuProps) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Subtle directional gradient scrim over live 3D background for crisp contrast */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(100deg, rgba(5,8,6,0.88) 0%, rgba(5,8,6,0.56) 44%, rgba(5,8,6,0.16) 100%)',
        }}
      />

      {/* Top row: minimal edition line + Install button */}
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/pwa-192x192.png"
            alt="AZ CRAZY 3D"
            className="h-9 w-9 rounded-lg border border-[#39ff14]/50 object-cover"
          />
          <span className="font-mono text-xs tracking-widest text-[#39ff14]">
            OPEN-WORLD 3D ADVENTURE
          </span>
        </div>
        <div className="flex items-center gap-3">
          {savedGame && (
            <span className="hidden font-mono text-xs text-neutral-300 sm:inline">
              Save: {savedGame.currentArea} · {savedGame.discoveredAreas.length}/{TOTAL_DISCOVERABLE_AREAS} Areas
            </span>
          )}
          <PWAInstallButton />
        </div>
      </div>

      {/* Main Left-Aligned Title & Action Stack (leaves live 3D house visible on the right!) */}
      <div className="relative my-auto max-w-md">
        <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
          AZ CRAZY <span className="text-[#39ff14]">3D</span>
        </h1>
        <p className="font-display mt-1 text-sm font-semibold tracking-[0.16em] text-neutral-200 sm:text-base">
          OGGY INFINITE WORLD
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:max-w-[300px]">
          <button
            type="button"
            onClick={onPlay}
            className="flex min-h-[48px] w-full items-center justify-between rounded-md bg-[#39ff14] px-5 py-3 font-display text-lg font-bold tracking-wider text-[#050806] transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>PLAY</span>
            <Play className="h-5 w-5 fill-[#050806]" />
          </button>

          <button
            type="button"
            onClick={onContinue}
            disabled={!savedGame}
            className={`flex min-h-[46px] w-full items-center justify-between rounded-md border px-5 py-2.5 font-display text-base font-semibold tracking-wider transition-colors ${
              savedGame
                ? 'border-[#39ff14]/60 bg-[#0b120e]/92 text-white hover:border-[#39ff14] hover:bg-[#132018]'
                : 'cursor-not-allowed border-neutral-800 bg-[#090d0b]/70 text-neutral-500'
            }`}
          >
            <span>CONTINUE</span>
            <RotateCcw className="h-4 w-4" />
          </button>

          {/* Playable Character Selector: Oggy & Unlockable Jack */}
          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onSelectCharacter('oggy')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border text-xs font-bold tracking-wider transition-colors ${
                activeCharacter === 'oggy'
                  ? 'border-[#39ff14] bg-[#16341f]/90 text-[#39ff14]'
                  : 'border-neutral-700/80 bg-[#0b120e]/85 text-neutral-300 hover:border-neutral-500'
              }`}
            >
              <span>OGGY</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectCharacter('jack')}
              disabled={!jackUnlocked}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border text-xs font-bold tracking-wider transition-colors ${
                activeCharacter === 'jack' && jackUnlocked
                  ? 'border-[#39ff14] bg-[#1f3416]/90 text-[#9de665]'
                  : jackUnlocked
                  ? 'border-neutral-700/80 bg-[#0b120e]/85 text-neutral-200 hover:border-[#9de665]'
                  : 'cursor-not-allowed border-neutral-800 bg-[#090d0b]/70 text-neutral-500'
              }`}
            >
              {!jackUnlocked && <Lock className="h-3 w-3" />}
              <span>JACK</span>
            </button>
          </div>

          <div className="mt-1 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenPanel('settings')}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-neutral-700/80 bg-[#0b120e]/90 px-3 py-2 text-sm font-semibold text-neutral-100 transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
            >
              <Settings className="h-4 w-4" />
              <span>SETTINGS</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPanel('graphics')}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-neutral-700/80 bg-[#0b120e]/90 px-3 py-2 text-sm font-semibold text-neutral-100 transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
            >
              <Monitor className="h-4 w-4" />
              <span>GRAPHICS</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPanel('sound')}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-neutral-700/80 bg-[#0b120e]/90 px-3 py-2 text-sm font-semibold text-neutral-100 transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
            >
              <Volume2 className="h-4 w-4" />
              <span>SOUND</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenPanel('about')}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-neutral-700/80 bg-[#0b120e]/90 px-3 py-2 text-sm font-semibold text-neutral-100 transition-colors hover:border-[#39ff14] hover:text-[#39ff14]"
            >
              <Info className="h-4 w-4" />
              <span>ABOUT</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Controls Summary */}
      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-300">
        <span>WASD: Move</span>
        <span aria-hidden="true">·</span>
        <span>Drag: Look</span>
        <span aria-hidden="true">·</span>
        <span>F: Hit</span>
        <span aria-hidden="true">·</span>
        <span>E: Use / Open</span>
        <span aria-hidden="true">·</span>
        <span>Space: Jump</span>
      </div>
    </div>
  );
}
