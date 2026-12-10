'use client';

import { useEffect } from 'react';

export function OfflineRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Gagal mendaftarkan Service Worker:', err);
      });
    }
  }, []);

  return null;
}