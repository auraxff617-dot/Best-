import { X, Maximize2, Minimize2, VolumeX, Volume2 } from 'lucide-react';
import { GameSettings, GraphicsQuality, MenuPanel, TimeMode, WeatherMode } from '../game/types';

interface SettingsModalProps {
  panel: MenuPanel;
  settings: GameSettings;
  isFullscreen: boolean;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  onToggleFullscreen: () => void;
  onSwitchPanel: (panel: MenuPanel) => void;
}

const QUALITIES: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];
const TIME_MODES: Array<{ id: TimeMode; label: string }> = [
  { id: 'cycle', label: 'Cycle' },
  { id: 'morning', label: 'Morning' },
  { id: 'noon', label: 'Noon' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'night', label: 'Night' },
];
const WEATHER_MODES: Array<{ id: WeatherMode; label: string }> = [
  { id: 'cycle', label: 'Dynamic' },
  { id: 'clear', label: 'Clear' },
  { id: 'rain', label: 'Rain' },
];

export function SettingsModal({
  panel,
  settings,
  isFullscreen,
  onChange,
  onClose,
  onToggleFullscreen,
  onSwitchPanel,
}: SettingsModalProps) {
  if (panel === 'none') return null;

  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const tabs: Array<{ id: MenuPanel; label: string }> = [
    { id: 'settings', label: 'Settings' },
    { id: 'graphics', label: 'Graphics' },
    { id: 'sound', label: 'Sound' },
    { id: 'about', label: 'About' },
  ];

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-[#030504]/80 p-4">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-lg border border-[#39ff14]/45 bg-[#0a100c] text-white shadow-2xl">
        {/* Header with tabs */}
        <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-3.5">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSwitchPanel(t.id)}
                className={`whitespace-nowrap rounded px-3 py-1.5 font-display text-sm font-semibold transition-colors ${
                  panel === t.id
                    ? 'bg-[#39ff14] text-[#050806]'
                    : 'text-neutral-300 hover:bg-[#142018] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-neutral-700 text-neutral-300 hover:border-[#39ff14] hover:text-[#39ff14]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="game-scroll flex-1 space-y-5 overflow-y-auto p-5 text-sm">
          {panel === 'settings' && (
            <>
              <div>
                <div className="mb-2 flex justify-between">
                  <span className="font-medium text-neutral-200">Camera Sensitivity</span>
                  <span className="font-mono text-[#39ff14]">{settings.cameraSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  value={settings.cameraSensitivity}
                  onChange={(e) => update('cameraSensitivity', parseFloat(e.target.value))}
                  className="neon-range w-full"
                />
              </div>

              <div className="border-t border-neutral-800/80 pt-4">
                <div className="mb-2 flex justify-between">
                  <span className="font-medium text-neutral-200">Camera Distance (Close ↔ Wide)</span>
                  <span className="font-mono text-[#39ff14]">{settings.cameraDistance.toFixed(1)}m</span>
                </div>
                <input
                  type="range"
                  min={2.2}
                  max={7.5}
                  step={0.1}
                  value={settings.cameraDistance}
                  onChange={(e) => update('cameraDistance', parseFloat(e.target.value))}
                  className="neon-range w-full"
                />
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800/80 pt-4">
                <span className="font-medium text-neutral-200">Over-the-Shoulder Framing</span>
                <button
                  type="button"
                  onClick={() => update('shoulderOffset', !settings.shoulderOffset)}
                  className={`min-h-[38px] rounded px-4 font-mono text-xs font-bold ${
                    settings.shoulderOffset ? 'bg-[#39ff14] text-[#050806]' : 'border border-neutral-700 bg-[#121c16] text-neutral-300'
                  }`}
                >
                  {settings.shoulderOffset ? 'ON' : 'CENTER'}
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800/80 pt-4">
                <span className="font-medium text-neutral-200">Invert Camera Y-Axis</span>
                <button
                  type="button"
                  onClick={() => update('invertY', !settings.invertY)}
                  className={`min-h-[38px] rounded px-4 font-mono text-xs font-bold ${
                    settings.invertY ? 'bg-[#39ff14] text-[#050806]' : 'border border-neutral-700 bg-[#121c16] text-neutral-300'
                  }`}
                >
                  {settings.invertY ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="border-t border-neutral-800/80 pt-4">
                <div className="mb-2 font-medium text-neutral-200">Mobile Touch Controls</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['auto', 'always', 'hidden'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => update('showTouchControls', mode)}
                      className={`min-h-[40px] rounded font-display text-xs font-semibold uppercase tracking-wide ${
                        settings.showTouchControls === mode
                          ? 'bg-[#39ff14] text-[#050806]'
                          : 'border border-neutral-700 bg-[#121c16] text-neutral-300 hover:border-[#39ff14]/60'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-neutral-800/80 pt-4">
                <div className="mb-2 font-medium text-neutral-200">Time of Day</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {TIME_MODES.map((tm) => (
                    <button
                      key={tm.id}
                      type="button"
                      onClick={() => update('timeMode', tm.id)}
                      className={`min-h-[38px] rounded text-xs font-semibold ${
                        settings.timeMode === tm.id
                          ? 'bg-[#39ff14] text-[#050806]'
                          : 'border border-neutral-700 bg-[#121c16] text-neutral-300'
                      }`}
                    >
                      {tm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-neutral-800/80 pt-4">
                <div className="mb-2 font-medium text-neutral-200">Weather</div>
                <div className="grid grid-cols-3 gap-2">
                  {WEATHER_MODES.map((wm) => (
                    <button
                      key={wm.id}
                      type="button"
                      onClick={() => update('weatherMode', wm.id)}
                      className={`min-h-[38px] rounded text-xs font-semibold ${
                        settings.weatherMode === wm.id
                          ? 'bg-[#39ff14] text-[#050806]'
                          : 'border border-neutral-700 bg-[#121c16] text-neutral-300'
                      }`}
                    >
                      {wm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800/80 pt-4">
                <span className="font-medium text-neutral-200">Show Radar Minimap</span>
                <button
                  type="button"
                  onClick={() => update('showMinimap', !settings.showMinimap)}
                  className={`min-h-[38px] rounded px-4 font-mono text-xs font-bold ${
                    settings.showMinimap ? 'bg-[#39ff14] text-[#050806]' : 'border border-neutral-700 bg-[#121c16] text-neutral-300'
                  }`}
                >
                  {settings.showMinimap ? 'ON' : 'OFF'}
                </button>
              </div>
            </>
          )}

          {panel === 'graphics' && (
            <>
              <div>
                <div className="mb-2 font-medium text-neutral-200">Graphics Quality</div>
                <div className="grid grid-cols-4 gap-2">
                  {QUALITIES.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => update('graphicsQuality', q)}
                      className={`min-h-[42px] rounded font-display text-xs font-bold uppercase tracking-wider ${
                        settings.graphicsQuality === q
                          ? 'bg-[#39ff14] text-[#050806]'
                          : 'border border-neutral-700 bg-[#121c16] text-neutral-300 hover:border-[#39ff14]/60'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800/80 pt-4">
                <div>
                  <div className="font-medium text-neutral-200">Dynamic Shadows</div>
                  <div className="text-xs text-neutral-400">Turn off for higher FPS on older phones</div>
                </div>
                <button
                  type="button"
                  onClick={() => update('shadowsEnabled', !settings.shadowsEnabled)}
                  className={`min-h-[38px] rounded px-4 font-mono text-xs font-bold ${
                    settings.shadowsEnabled ? 'bg-[#39ff14] text-[#050806]' : 'border border-neutral-700 bg-[#121c16] text-neutral-300'
                  }`}
                >
                  {settings.shadowsEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800/80 pt-4">
                <div>
                  <div className="font-medium text-neutral-200">Subtle Light Bloom</div>
                  <div className="text-xs text-neutral-400">Off by default for natural, realistic lighting</div>
                </div>
                <button
                  type="button"
                  onClick={() => update('bloomEnabled', !settings.bloomEnabled)}
                  className={`min-h-[38px] rounded px-4 font-mono text-xs font-bold ${
                    settings.bloomEnabled ? 'bg-[#39ff14] text-[#050806]' : 'border border-neutral-700 bg-[#121c16] text-neutral-300'
                  }`}
                >
                  {settings.bloomEnabled ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="border-t border-neutral-800/80 pt-4">
                <div className="mb-2 flex justify-between">
                  <span className="font-medium text-neutral-200">Field of View (FOV)</span>
                  <span className="font-mono text-[#39ff14]">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={55}
                  max={85}
                  step={1}
                  value={settings.fov}
                  onChange={(e) => update('fov', parseInt(e.target.value, 10))}
                  className="neon-range w-full"
                />
              </div>

              <div className="flex items-center justify-between border-t border-neutral-800/80 pt-4">
                <span className="font-medium text-neutral-200">Display Mode</span>
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="flex min-h-[40px] items-center gap-2 rounded border border-[#39ff14]/60 bg-[#112016] px-4 text-xs font-semibold text-[#39ff14] hover:bg-[#193020]"
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  <span>{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
                </button>
              </div>
            </>
          )}

          {panel === 'sound' && (
            <>
              <div className="flex items-center justify-between">
                <span className="font-medium text-neutral-200">Audio Output</span>
                <button
                  type="button"
                  onClick={() => update('muted', !settings.muted)}
                  className={`flex min-h-[40px] items-center gap-2 rounded px-4 text-xs font-bold ${
                    settings.muted
                      ? 'border border-red-500/60 bg-red-950/60 text-red-300'
                      : 'bg-[#39ff14] text-[#050806]'
                  }`}
                >
                  {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  <span>{settings.muted ? 'Muted' : 'Active'}</span>
                </button>
              </div>

              <div className="border-t border-neutral-800/80 pt-4">
                <div className="mb-2 flex justify-between">
                  <span className="text-neutral-200">Master Volume</span>
                  <span className="font-mono text-[#39ff14]">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => update('masterVolume', parseFloat(e.target.value))}
                  className="neon-range w-full"
                />
              </div>

              <div>
                <div className="mb-2 flex justify-between">
                  <span className="text-neutral-200">Combat & Foley SFX</span>
                  <span className="font-mono text-[#39ff14]">{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) => update('sfxVolume', parseFloat(e.target.value))}
                  className="neon-range w-full"
                />
              </div>

              <div>
                <div className="mb-2 flex justify-between">
                  <span className="text-neutral-200">Rain & Environment</span>
                  <span className="font-mono text-[#39ff14]">{Math.round(settings.ambientVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.ambientVolume}
                  onChange={(e) => update('ambientVolume', parseFloat(e.target.value))}
                  className="neon-range w-full"
                />
              </div>
            </>
          )}

          {panel === 'about' && (
            <div className="space-y-3 text-neutral-300 leading-relaxed">
              <div className="font-display text-xl font-bold text-[#39ff14]">
                AZ CRAZY 3D – OGGY INFINITE WORLD
              </div>
              <p>
                A real-time, open-world 3D adventure running directly in desktop and Android mobile browsers using Three.js and Web Audio synthesis.
              </p>
              <div className="border-t border-neutral-800 pt-3">
                <div className="font-semibold text-white">Highlights to Explore</div>
                <ul className="mt-1.5 list-inside list-disc space-y-1 text-xs text-neutral-300">
                  <li>Oggy&apos;s multi-floor house with living room, kitchen, bedrooms, bathrooms, balcony, garage & rooftop</li>
                  <li>4-floor working elevator + staircases linking Basement Bunker to Rooftop</li>
                  <li>Hidden sliding bookshelf door leading to the Infinite Corridor, Giant Room & Zero-G Chamber</li>
                  <li>Underground brick tunnels linking the garage hatch to the Town Park manhole</li>
                  <li>Swimming pool, garden trampoline, neighboring houses, playground & AZ Mart</li>
                  <li>Autonomous Joey, Dee Dee & Marky AI with hiding, stealing, pranks, traps & cooperative attacks</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
