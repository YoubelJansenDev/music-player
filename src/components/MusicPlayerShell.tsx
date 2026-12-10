'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DesktopPlayer } from './DesktopPlayer';
import { IpodClassic } from './IpodClassic';
import { ModernPlayer } from './ModernPlayer';
import { useTheme } from '@/context/ThemeContext';
import {
  CloseIcon,
  MoonIcon,
  SunIcon,
  UploadIcon,
  WallpaperIcon,
} from './Icons';

type ThemeMode = 'desktop' | 'mobile' | 'vinyl' | 'ipod';

const STORAGE_KEY = 'nocturne-layout-mode';

const BG_PRESETS = [
  { id: 'default', label: 'Nocturne Default', type: 'default' as const, value: '' },
  {
    id: 'obsidian',
    label: 'Obsidian',
    type: 'gradient' as const,
    value: 'radial-gradient(circle at top, #272329 0%, #111114 65%, #09090b 100%)',
  },
  {
    id: 'burgundy',
    label: 'Midnight Burgundy',
    type: 'gradient' as const,
    value: 'radial-gradient(circle at top, #4d1a24 0%, #1b0d12 58%, #0c090b 100%)',
  },
  {
    id: 'paper',
    label: 'Warm Parchment',
    type: 'gradient' as const,
    value: 'radial-gradient(circle at top, #f7f1e6 0%, #e9dfd0 65%, #dfd2be 100%)',
  },
  {
    id: 'forest',
    label: 'Deep Pine',
    type: 'gradient' as const,
    value: 'radial-gradient(circle at top, #1b312d 0%, #0f1918 65%, #090d0d 100%)',
  },
  {
    id: 'slate',
    label: 'Evening Slate',
    type: 'gradient' as const,
    value: 'radial-gradient(circle at top, #253042 0%, #12161f 65%, #0a0c10 100%)',
  },
];

export function MusicPlayerShell() {
  const {
    colorMode,
    toggleColorMode,
    desktopBg,
    mobileBg,
    setBackgroundPreset,
    setBackgroundImage,
    resetBackground,
  } = useTheme();

  const [theme, setTheme] = useState<ThemeMode>('mobile');
  const [isOffline, setIsOffline] = useState(false);
  const [bgModalOpen, setBgModalOpen] = useState(false);
  const [bgTab, setBgTab] = useState<'desktop' | 'mobile'>('mobile');

  const bgFileRef = useRef<HTMLInputElement | null>(null);
  const isLight = colorMode === 'light';

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (
      saved === 'desktop' ||
      saved === 'mobile' ||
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

  // Desktop memakai desktopBg; Mobile, Vinyl, dan iPod berbagi mobileBg
  const activeBg = theme === 'desktop' ? desktopBg : mobileBg;

  const pageBackgroundStyle: React.CSSProperties = (() => {
    if (activeBg.type === 'image' && activeBg.value) {
      return {
        backgroundImage: `url(${activeBg.value})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }
    if (activeBg.type === 'color' && activeBg.value) {
      return { backgroundColor: activeBg.value };
    }
    if (activeBg.type === 'gradient' && activeBg.value) {
      return { backgroundImage: activeBg.value };
    }
    return isLight
      ? {
          backgroundImage:
            'radial-gradient(circle at top, #F5EFE4 0%, #EAE1D3 60%, #E0D5C4 100%)',
        }
      : {
          backgroundImage:
            'radial-gradient(circle at top, #23191D 0%, #121215 58%, #0B0B0D 100%)',
        };
  })();

  const handleUploadBg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await setBackgroundImage(bgTab, file);
    e.target.value = '';
  };

  const selectedBgForModal = bgTab === 'desktop' ? desktopBg : mobileBg;

  return (
    <main
      style={pageBackgroundStyle}
      className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center p-3 overflow-y-auto transition-all duration-300"
    >
      {/* Lapisan scrim halus saat memakai foto wallpaper */}
      {activeBg.type === 'image' && (
        <div
          className={`pointer-events-none fixed inset-0 ${
            isLight ? 'bg-[#F5EFE4]/35' : 'bg-black/45'
          }`}
        />
      )}

      <div className="relative z-10 w-full flex flex-col items-center gap-3">
        {/* TOP BAR SWITCHER */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div
            className={`inline-flex items-center p-1 rounded-full border backdrop-blur-md ${
              isLight
                ? 'bg-[#FAF6EE]/85 border-[#DCD1BF]'
                : 'bg-[#17171B]/85 border-white/10'
            }`}
          >
            {(
              [
                { id: 'desktop', label: 'Desktop' },
                { id: 'mobile', label: 'Mobile' },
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
                      ? isLight
                        ? 'bg-[#7A1626] text-[#FAF6EE] shadow-sm'
                        : 'bg-[#F5EFE6] text-[#141417] shadow-sm'
                      : isLight
                      ? 'text-[#6D645B] hover:text-[#1D1B19]'
                      : 'text-[#9B958E] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Toggle Dark / Light */}
          <button
            type="button"
            onClick={toggleColorMode}
            title={isLight ? 'Ganti ke Mode Gelap' : 'Ganti ke Mode Terang'}
            className={`w-8 h-8 rounded-full border backdrop-blur-md flex items-center justify-center transition-colors ${
              isLight
                ? 'bg-[#FAF6EE]/85 border-[#DCD1BF] text-[#1D1B19] hover:bg-[#EFE7DA]'
                : 'bg-[#17171B]/85 border-white/10 text-[#F5EFE6] hover:bg-white/15'
            }`}
          >
            {isLight ? <MoonIcon className="w-3.5 h-3.5" /> : <SunIcon className="w-3.5 h-3.5" />}
          </button>

          {/* Tombol Ganti Background */}
          <button
            type="button"
            onClick={() => {
              setBgTab(theme === 'desktop' ? 'desktop' : 'mobile');
              setBgModalOpen(true);
            }}
            title="Ganti Background"
            className={`h-8 px-3 rounded-full border backdrop-blur-md flex items-center gap-1.5 text-xs font-semibold transition-colors ${
              isLight
                ? 'bg-[#FAF6EE]/85 border-[#DCD1BF] text-[#1D1B19] hover:bg-[#EFE7DA]'
                : 'bg-[#17171B]/85 border-white/10 text-[#F5EFE6] hover:bg-white/15'
            }`}
          >
            <WallpaperIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Background</span>
          </button>

          {isOffline && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-600/20 border border-emerald-500/40 text-[10px] font-bold text-emerald-400 backdrop-blur-md">
              Offline
            </span>
          )}
        </div>

        {/* PLAYER UTAMA */}
        {theme === 'desktop' ? (
          <DesktopPlayer onOpenVinyl={() => handleSetTheme('vinyl')} />
        ) : theme === 'ipod' ? (
          <IpodClassic
            onSwitchTheme={(m) => handleSetTheme(m === 'vinyl' ? 'vinyl' : 'mobile')}
          />
        ) : (
          <ModernPlayer mode={theme} onChangeMode={handleSetTheme} />
        )}
      </div>

      {/* ==================== MODAL CUSTOM BACKGROUND ==================== */}
      {bgModalOpen && (
        <div
          onClick={() => setBgModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[380px] rounded-2xl border p-5 shadow-2xl space-y-4 ${
              isLight
                ? 'bg-[#FAF6EE] border-[#E3D8C6] text-[#1D1B19]'
                : 'bg-[#18181C] border-white/12 text-[#F5EFE6]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif-display text-2xl leading-none">
                  Atur Background
                </h3>
                <p className="text-[11px] opacity-65 mt-1">
                  Tersimpan otomatis secara offline di perangkat ini
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBgModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-black/10 opacity-70 hover:opacity-100"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Tab Target: Desktop vs Mobile / Vinyl / iPod */}
            <div
              className={`grid grid-cols-2 p-1 rounded-xl text-xs font-semibold ${
                isLight ? 'bg-[#ECE4D5]' : 'bg-white/[0.07]'
              }`}
            >
              <button
                type="button"
                onClick={() => setBgTab('desktop')}
                className={`py-1.5 rounded-lg transition-colors ${
                  bgTab === 'desktop'
                    ? 'bg-[#7A1626] text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setBgTab('mobile')}
                className={`py-1.5 rounded-lg transition-colors ${
                  bgTab === 'mobile'
                    ? 'bg-[#7A1626] text-white'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                Mobile · Vinyl · iPod
              </button>
            </div>

            {/* Preset Warna & Gradien */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider opacity-65 mb-2">
                Preset Tampilan
              </p>
              <div className="grid grid-cols-2 gap-2">
                {BG_PRESETS.map((preset) => {
                  const active =
                    selectedBgForModal.type === preset.type &&
                    selectedBgForModal.value === preset.value;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        void setBackgroundPreset(bgTab, preset.type, preset.value)
                      }
                      className={`px-3 py-2 rounded-xl border text-left text-xs font-medium flex items-center gap-2 transition-all ${
                        active
                          ? 'border-[#7A1626] ring-1 ring-[#7A1626]'
                          : isLight
                          ? 'border-[#DFD5C4] hover:bg-[#EFE8DB]'
                          : 'border-white/10 hover:bg-white/[0.06]'
                      }`}
                    >
                      <span
                        style={{
                          background:
                            preset.value ||
                            (isLight ? '#EFE8DB' : '#18181C'),
                        }}
                        className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pilih Warna Bebas + Upload Gambar */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <label
                className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                  isLight
                    ? 'border-[#DFD5C4] bg-white hover:bg-[#F3EDE2]'
                    : 'border-white/12 bg-white/[0.06] hover:bg-white/[0.1]'
                }`}
              >
                <input
                  type="color"
                  value={
                    selectedBgForModal.type === 'color'
                      ? selectedBgForModal.value
                      : '#141418'
                  }
                  onChange={(e) =>
                    void setBackgroundPreset(bgTab, 'color', e.target.value)
                  }
                  className="w-4 h-4 rounded cursor-pointer bg-transparent border-0"
                />
                <span>Warna Bebas</span>
              </label>

              <input
                ref={bgFileRef}
                type="file"
                accept="image/*"
                onChange={handleUploadBg}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => bgFileRef.current?.click()}
                className="px-3 py-2.5 rounded-xl bg-[#7A1626] hover:bg-[#8E1C2F] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <UploadIcon className="w-3.5 h-3.5" />
                <span>Upload Foto</span>
              </button>
            </div>

            {selectedBgForModal.type !== 'default' && (
              <button
                type="button"
                onClick={() => void resetBackground(bgTab)}
                className="w-full py-2 rounded-xl border border-red-500/30 text-red-500 hover:bg-red-500/10 text-xs font-semibold"
              >
                Reset ke Default
              </button>
            )}
          </div>
        </div>
      )}
    </main>
  );
}