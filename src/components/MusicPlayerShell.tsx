'use client';

import React, { useEffect, useState } from 'react';
import { DesktopPlayer } from './DesktopPlayer';
import { IpodClassic } from './IpodClassic';
import { ModernPlayer } from './ModernPlayer';

type ThemeMode = 'desktop' | 'modern' | 'vinyl' | 'ipod';

const STORAGE_KEY = 'music-player-theme-mode';

export function MusicPlayerShell() {
  const [theme, setTheme] = useState<ThemeMode>('modern');
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (
      saved === 'desktop' ||
      saved === 'modern' ||
      saved === 'vinyl' ||
      saved === 'ipod'
    ) {
      setTheme(saved);
    } else if (window.innerWidth >= 1024) {
      setTheme('desktop');
    }

    const updateStatus = () => setIsOffline(!navigator.onLine);
    updateStatus();
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
    };
  }, []);

  const handleSetTheme = (next: ThemeMode) => {
    setTheme(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {/* Bar Pemilih Tema + Status Offline */}
      <div className="flex items-center gap-2">
        <div className="inline-flex items-center p-1 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md">
          {(
            [
              { id: 'desktop', label: 'Desktop' },
              { id: 'modern', label: 'Modern' },
              { id: 'vinyl', label: 'Vinyl' },
              { id: 'ipod', label: 'iPod' },
            ] as const
          ).map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSetTheme(item.id)}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#6d28d9] to-[#e11d48] text-white shadow'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {isOffline && (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
            Offline
          </span>
        )}
      </div>

      {/* Player Utama */}
      {theme === 'desktop' ? (
        <DesktopPlayer />
      ) : theme === 'ipod' ? (
        <IpodClassic onSwitchTheme={(m) => handleSetTheme(m)} />
      ) : (
        <ModernPlayer mode={theme} onChangeMode={handleSetTheme} />
      )}
    </div>
  );
}