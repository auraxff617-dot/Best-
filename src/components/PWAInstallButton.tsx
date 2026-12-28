import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex min-h-[40px] items-center gap-2 rounded-md border border-[#39ff14]/70 bg-[#102415] px-4 py-2 font-display text-xs font-bold tracking-wider text-[#39ff14] transition-colors hover:bg-[#39ff14] hover:text-[#050806]"
      >
        <Download className="h-4 w-4" />
        <span>INSTALL APP</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex min-h-[40px] items-center gap-2 rounded-md border border-[#39ff14]/60 bg-[#0d1911] px-3.5 py-2 font-display text-xs font-semibold text-[#39ff14]"
        >
          <Download className="h-3.5 w-3.5" />
          <span>ADD TO HOME</span>
        </button>

        {showIOSGuide && (
          <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#030504]/85 p-4">
            <div className="w-full max-w-sm rounded-lg border border-[#39ff14]/50 bg-[#0a100c] p-5 text-white">
              <h3 className="font-display text-lg font-bold text-[#39ff14]">Install AZ CRAZY 3D</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                1. Tap the <strong>Share</strong> icon in Safari.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[40px] w-full rounded bg-[#39ff14] font-display text-sm font-bold text-[#050806]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
