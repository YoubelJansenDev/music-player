'use client';

import React, { useRef, useCallback } from 'react';
import { NextIcon, PauseIcon, PlayIcon, PrevIcon } from './Icons';

interface ClickWheelProps {
  onScroll: (direction: 1 | -1) => void;
  onSelect: () => void;
  onMenu: () => void;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  clickSoundEnabled?: boolean;
}

export function ClickWheel({
  onScroll,
  onSelect,
  onMenu,
  onPlayPause,
  onNext,
  onPrev,
  clickSoundEnabled = true,
}: ClickWheelProps) {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const isDraggingRef = useRef(false);
  const lastAngleRef = useRef<number | null>(null);
  const accumulatedAngleRef = useRef(0);
  const suppressClickRef = useRef(false);

  // Efek suara "tik" khas Click Wheel iPod menggunakan Web Audio API
  const playTickSound = useCallback(() => {
    if (!clickSoundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1100, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.012);

      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.012);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.015);
    } catch {
      // Abaikan jika browser membatasi Web Audio sebelum interaksi
    }
  }, [clickSoundEnabled]);

  const getAngleFromCenter = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    suppressClickRef.current = false;
    accumulatedAngleRef.current = 0;
    lastAngleRef.current = getAngleFromCenter(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || lastAngleRef.current === null) return;

    const currentAngle = getAngleFromCenter(e.clientX, e.clientY);
    let delta = currentAngle - lastAngleRef.current;

    // Tangani lompatan sudut dari 180 ke -180 derajat
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    lastAngleRef.current = currentAngle;
    accumulatedAngleRef.current += delta;

    // Setiap putaran ~22 derajat dianggap 1 langkah scroll
    const STEP_DEG = 22;
    if (Math.abs(accumulatedAngleRef.current) >= STEP_DEG) {
      const direction: 1 | -1 = accumulatedAngleRef.current > 0 ? 1 : -1;
      accumulatedAngleRef.current = 0;
      suppressClickRef.current = true;
      playTickSound();
      onScroll(direction);
    }
  };

  const handlePointerEnd = () => {
    isDraggingRef.current = false;
    lastAngleRef.current = null;
    accumulatedAngleRef.current = 0;
  };

  // Deteksi klik tombol MENU / PREV / NEXT / PLAY berdasarkan posisi sentuhan di ring
  const handleWheelClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);

    playTickSound();

    if (Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) onMenu();
      else onPlayPause();
    } else {
      if (dx < 0) onPrev();
      else onNext();
    }
  };

  return (
    <div className="relative flex items-center justify-center">
      {/* Cincin Luar Click Wheel */}
      <div
        ref={wheelRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerEnd}
        onClick={handleWheelClick}
        style={{ touchAction: 'none' }}
        className="relative h-56 w-56 rounded-full bg-gradient-to-b from-[#ffffff] to-[#f1f2f4] shadow-[inset_0_2px_6px_rgba(255,255,255,0.9),0_2px_10px_rgba(0,0,0,0.18)] border border-neutral-300/80 cursor-pointer active:brightness-[0.98]"
      >
        {/* Label MENU (Atas) */}
        <span className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 text-[11px] font-bold tracking-[0.12em] text-neutral-400">
          MENU
        </span>

        {/* Label PREV (Kiri) */}
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 flex items-center justify-center text-neutral-400">
          <PrevIcon className="w-3.5 h-3.5" />
        </span>

        {/* Label NEXT (Kanan) */}
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center text-neutral-400">
          <NextIcon className="w-3.5 h-3.5" />
        </span>

        {/* Label PLAY/PAUSE (Bawah) */}
        <span className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center justify-center gap-0.5 text-neutral-400">
          <PlayIcon className="w-3 h-3" />
          <PauseIcon className="w-3 h-3" />
        </span>

        {/* Tombol Tengah (Select) */}
        <button
          type="button"
          aria-label="Select"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            playTickSound();
            onSelect();
          }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[76px] w-[76px] rounded-full bg-gradient-to-b from-[#d8dadd] via-[#e6e7e9] to-[#cfd1d5] border border-neutral-300 shadow-[inset_0_2px_5px_rgba(0,0,0,0.12),0_1px_2px_rgba(255,255,255,0.8)] active:scale-95 transition-transform"
        />
      </div>
    </div>
  );
}