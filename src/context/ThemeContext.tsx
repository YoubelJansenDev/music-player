'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { db } from '@/lib/db';

export type ColorMode = 'dark' | 'light';

export interface BackgroundConfig {
  type: 'default' | 'color' | 'gradient' | 'image';
  value: string; // hex color, CSS gradient, atau objectURL gambar
}

interface ThemeContextType {
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
  toggleColorMode: () => void;
  desktopBg: BackgroundConfig;
  mobileBg: BackgroundConfig;
  setBackgroundPreset: (
    target: 'desktop' | 'mobile',
    type: 'default' | 'color' | 'gradient',
    value: string
  ) => Promise<void>;
  setBackgroundImage: (target: 'desktop' | 'mobile', file: File) => Promise<void>;
  resetBackground: (target: 'desktop' | 'mobile') => Promise<void>;
}

const DEFAULT_BG: BackgroundConfig = { type: 'default', value: '' };
const COLOR_MODE_KEY = 'nocturne-color-mode';

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [colorMode, setColorModeState] = useState<ColorMode>('dark');
  const [desktopBg, setDesktopBg] = useState<BackgroundConfig>(DEFAULT_BG);
  const [mobileBg, setMobileBg] = useState<BackgroundConfig>(DEFAULT_BG);

  const desktopUrlRef = useRef<string | null>(null);
  const mobileUrlRef = useRef<string | null>(null);

  const loadBackgrounds = useCallback(async () => {
    try {
      const [desk, mob] = await Promise.all([
        db.settings.get('bg-desktop'),
        db.settings.get('bg-mobile'),
      ]);

      if (desk) {
        if (desk.type === 'image' && desk.imageBlob) {
          if (desktopUrlRef.current) URL.revokeObjectURL(desktopUrlRef.current);
          const url = URL.createObjectURL(desk.imageBlob);
          desktopUrlRef.current = url;
          setDesktopBg({ type: 'image', value: url });
        } else {
          setDesktopBg({ type: desk.type, value: desk.value ?? '' });
        }
      }

      if (mob) {
        if (mob.type === 'image' && mob.imageBlob) {
          if (mobileUrlRef.current) URL.revokeObjectURL(mobileUrlRef.current);
          const url = URL.createObjectURL(mob.imageBlob);
          mobileUrlRef.current = url;
          setMobileBg({ type: 'image', value: url });
        } else {
          setMobileBg({ type: mob.type, value: mob.value ?? '' });
        }
      }
    } catch (err) {
      console.warn('Gagal memuat background tersimpan:', err);
    }
  }, []);

  useEffect(() => {
    const savedMode = window.localStorage.getItem(COLOR_MODE_KEY);
    if (savedMode === 'dark' || savedMode === 'light') {
      setColorModeState(savedMode);
    }
    void loadBackgrounds();

    return () => {
      if (desktopUrlRef.current) URL.revokeObjectURL(desktopUrlRef.current);
      if (mobileUrlRef.current) URL.revokeObjectURL(mobileUrlRef.current);
    };
  }, [loadBackgrounds]);

  const setColorMode = useCallback((mode: ColorMode) => {
    setColorModeState(mode);
    window.localStorage.setItem(COLOR_MODE_KEY, mode);
  }, []);

  const toggleColorMode = useCallback(() => {
    setColorModeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      window.localStorage.setItem(COLOR_MODE_KEY, next);
      return next;
    });
  }, []);

  const setBackgroundPreset = useCallback(
    async (
      target: 'desktop' | 'mobile',
      type: 'default' | 'color' | 'gradient',
      value: string
    ) => {
      const key = target === 'desktop' ? 'bg-desktop' : 'bg-mobile';
      await db.settings.put({ key, type, value });

      if (target === 'desktop') {
        if (desktopUrlRef.current) {
          URL.revokeObjectURL(desktopUrlRef.current);
          desktopUrlRef.current = null;
        }
        setDesktopBg({ type, value });
      } else {
        if (mobileUrlRef.current) {
          URL.revokeObjectURL(mobileUrlRef.current);
          mobileUrlRef.current = null;
        }
        setMobileBg({ type, value });
      }
    },
    []
  );

  const setBackgroundImage = useCallback(
    async (target: 'desktop' | 'mobile', file: File) => {
      const key = target === 'desktop' ? 'bg-desktop' : 'bg-mobile';
      await db.settings.put({ key, type: 'image', imageBlob: file });
      const url = URL.createObjectURL(file);

      if (target === 'desktop') {
        if (desktopUrlRef.current) URL.revokeObjectURL(desktopUrlRef.current);
        desktopUrlRef.current = url;
        setDesktopBg({ type: 'image', value: url });
      } else {
        if (mobileUrlRef.current) URL.revokeObjectURL(mobileUrlRef.current);
        mobileUrlRef.current = url;
        setMobileBg({ type: 'image', value: url });
      }
    },
    []
  );

  const resetBackground = useCallback(
    async (target: 'desktop' | 'mobile') => {
      await setBackgroundPreset(target, 'default', '');
    },
    [setBackgroundPreset]
  );

  return (
    <ThemeContext.Provider
      value={{
        colorMode,
        setColorMode,
        toggleColorMode,
        desktopBg,
        mobileBg,
        setBackgroundPreset,
        setBackgroundImage,
        resetBackground,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme harus dipakai di dalam ThemeProvider');
  }
  return ctx;
}