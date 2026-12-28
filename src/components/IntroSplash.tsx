import { useEffect, useState } from 'react';

interface IntroSplashProps {
  onDone: () => void;
}

export function IntroSplash({ onDone }: IntroSplashProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1700);
    const doneTimer = window.setTimeout(() => onDone(), 2250);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  const handleSkip = () => {
    setFading(true);
    window.setTimeout(() => onDone(), 180);
  };

  return (
    <div
      onClick={handleSkip}
      role="presentation"
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[#040705] transition-opacity duration-500 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center px-6">
        <div className="h-[3px] w-14 rounded-full bg-[#39ff14] shadow-[0_0_12px_rgba(57,255,20,0.75)]" />
        <h1 className="font-display mt-4 text-3xl font-extrabold tracking-[0.2em] text-white sm:text-4xl">
          AZHAN <span className="text-[#39ff14]">GAMES</span>
        </h1>
        <div className="mt-4 h-[2px] w-24 rounded-full bg-gradient-to-r from-transparent via-[#39ff14]/80 to-transparent" />
      </div>
    </div>
  );
}
