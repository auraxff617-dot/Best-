import React, { useRef, useState } from 'react';
import { ArrowUp, Zap, Hand, Shield, Swords } from 'lucide-react';

interface MobileControlsProps {
  visible: boolean;
  isRunning: boolean;
  isDriving: boolean;
  interactPrompt: string | null;
  attackCooldown: number;
  dodgeCooldown: number;
  onJoystick: (x: number, y: number) => void;
  onJump: () => void;
  onAttack: () => void;
  onDodge: () => void;
  onInteract: () => void;
  onRunToggle: () => void;
}

export function MobileControls({
  visible,
  isRunning,
  isDriving,
  interactPrompt,
  attackCooldown,
  dodgeCooldown,
  onJoystick,
  onJump,
  onAttack,
  onDodge,
  onInteract,
  onRunToggle,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const activeTouchId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 42;

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onJoystick(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    activeTouchId.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const onPadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activeTouchId.current !== null) return;
    activeTouchId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const onPadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activeTouchId.current) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const onPadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activeTouchId.current) return;
    e.stopPropagation();
    resetStick();
  };

  const useGlowActive = Boolean(interactPrompt) || isDriving;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 pb-5 sm:p-6">
      {/* LEFT: Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={onPadPointerDown}
        onPointerMove={onPadPointerMove}
        onPointerUp={onPadPointerUp}
        onPointerCancel={onPadPointerUp}
        className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-[#39ff14]/45 bg-[#080f0b]/65 sm:h-32 sm:w-32"
      >
        <div className="h-14 w-14 rounded-full border border-[#39ff14]/25" />
        <div
          className="absolute h-12 w-12 rounded-full border-2 border-[#39ff14] bg-[#39ff14]/30 shadow-lg"
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
      </div>

      {/* RIGHT: Tactile Action Buttons Cluster with clear labels below each button */}
      <div className="pointer-events-auto relative flex items-end gap-2 sm:gap-3">
        {/* Run Toggle & Dodge stacked */}
        {!isDriving && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col items-center">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onRunToggle();
                }}
                className={`flex h-10 w-10 items-center justify-center rounded-full border text-xs font-bold transition-colors sm:h-11 sm:w-11 ${
                  isRunning
                    ? 'border-[#39ff14] bg-[#39ff14] text-[#050806]'
                    : 'border-white/30 bg-[#080f0b]/82 text-white'
                }`}
                aria-label="Run"
              >
                <Zap className="h-4.5 w-4.5" />
              </button>
              <span className="mt-0.5 whitespace-nowrap rounded bg-[#050806]/75 px-1 text-[9px] font-semibold leading-tight text-neutral-100">
                RUN
              </span>
            </div>

            <div className="flex flex-col items-center">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onDodge();
                }}
                className={`flex h-10 w-10 items-center justify-center rounded-full border text-xs font-bold sm:h-11 sm:w-11 ${
                  dodgeCooldown > 0
                    ? 'border-neutral-600 bg-[#080f0b]/55 text-neutral-500'
                    : 'border-cyan-400/75 bg-[#071518]/85 text-cyan-300 active:scale-95'
                }`}
                aria-label="Dodge"
              >
                <Shield className="h-4.5 w-4.5" />
              </button>
              <span className="mt-0.5 whitespace-nowrap rounded bg-[#050806]/75 px-1 text-[9px] font-semibold leading-tight text-neutral-100">
                DODGE
              </span>
            </div>
          </div>
        )}

        {/* Glowing USE / EXIT Button */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className={`flex h-13 w-13 items-center justify-center rounded-full border-2 transition-all active:scale-90 sm:h-14 sm:w-14 ${
              useGlowActive
                ? 'animate-pulse scale-105 border-[#39ff14] bg-[#163a20]/95 text-[#39ff14] shadow-[0_0_22px_rgba(57,255,20,0.9),0_0_8px_rgba(57,255,20,0.95)]'
                : 'border-white/30 bg-[#080f0b]/82 text-neutral-200'
            }`}
            aria-label={isDriving ? 'Exit Car' : 'Use'}
          >
            <Hand className="h-5.5 w-5.5" />
          </button>
          <span
            className={`mt-1 whitespace-nowrap rounded bg-[#050806]/80 px-1.5 py-0.5 text-center text-[9px] font-bold leading-tight ${
              useGlowActive ? 'text-[#39ff14]' : 'text-neutral-200'
            }`}
          >
            {isDriving ? 'EXIT · Car' : 'USE · Open'}
          </span>
        </div>

        {/* HIT Button */}
        {!isDriving && (
          <div className="flex flex-col items-center">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAttack();
              }}
              className={`flex h-13 w-13 items-center justify-center rounded-full border-2 transition-transform active:scale-90 sm:h-14 sm:w-14 ${
                attackCooldown > 0
                  ? 'border-neutral-600 bg-[#1a0f0f]/65 text-neutral-500'
                  : 'border-amber-400 bg-amber-500/25 text-amber-300'
              }`}
              aria-label="Hit"
            >
              <Swords className="h-5.5 w-5.5" />
            </button>
            <span className="mt-1 whitespace-nowrap rounded bg-[#050806]/80 px-1.5 py-0.5 text-[9px] font-bold leading-tight text-amber-300">
              HIT · Punch
            </span>
          </div>
        )}

        {/* Primary JUMP / BRAKE Button */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="flex h-15 w-15 items-center justify-center rounded-full border-2 border-[#39ff14] bg-[#39ff14]/25 text-[#39ff14] transition-transform active:scale-90 sm:h-16 sm:w-16"
            aria-label={isDriving ? 'Brake' : 'Jump'}
          >
            <ArrowUp className="h-6.5 w-6.5" />
          </button>
          <span className="mt-1 whitespace-nowrap rounded bg-[#050806]/80 px-1.5 py-0.5 text-[9px] font-bold leading-tight text-[#39ff14]">
            {isDriving ? 'BRAKE · Stop' : 'JUMP · Leap'}
          </span>
        </div>
      </div>
    </div>
  );
}
