'use client';

import React, { useMemo, useRef, useState } from 'react';
import { usePlayer, type TrackItem } from '@/context/PlayerContext';
import { importAudioFiles } from '@/lib/importTracks';
import { TrackActionMenu } from './TrackActionMenu';

export type VisualMode = 'modern' | 'vinyl';

interface ModernPlayerProps {
  mode: VisualMode;
  onChangeMode: (mode: 'desktop' | 'modern' | 'vinyl' | 'ipod') => void;
}

const EQ_BARS = [
  { maxH: 38, dur: '0.85s', delay: '0.05s' },
  { maxH: 58, dur: '1.10s', delay: '0.20s' },
  { maxH: 32, dur: '0.75s', delay: '0.35s' },
  { maxH: 64, dur: '0.95s', delay: '0.10s' },
  { maxH: 48, dur: '1.20s', delay: '0.45s' },
  { maxH: 76, dur: '0.90s', delay: '0.15s' },
  { maxH: 52, dur: '1.05s', delay: '0.50s' },
  { maxH: 42, dur: '0.80s', delay: '0.25s' },
  { maxH: 82, dur: '1.15s', delay: '0.08s' },
  { maxH: 60, dur: '0.88s', delay: '0.30s' },
  { maxH: 36, dur: '1.00s', delay: '0.55s' },
  { maxH: 68, dur: '0.92s', delay: '0.18s' },
  { maxH: 92, dur: '1.08s', delay: '0.40s' },
  { maxH: 74, dur: '0.82s', delay: '0.12s' },
  { maxH: 44, dur: '1.18s', delay: '0.60s' },
  { maxH: 88, dur: '0.94s', delay: '0.22s' },
  { maxH: 100, dur: '1.02s', delay: '0.33s' },
  { maxH: 70, dur: '0.86s', delay: '0.48s' },
  { maxH: 54, dur: '1.12s', delay: '0.14s' },
  { maxH: 84, dur: '0.90s', delay: '0.38s' },
  { maxH: 96, dur: '1.06s', delay: '0.26s' },
  { maxH: 66, dur: '0.84s', delay: '0.52s' },
  { maxH: 46, dur: '1.16s', delay: '0.09s' },
  { maxH: 78, dur: '0.96s', delay: '0.31s' },
  { maxH: 62, dur: '1.04s', delay: '0.44s' },
  { maxH: 40, dur: '0.78s', delay: '0.19s' },
];

function formatTime(sec: number): string {
  if (!sec || Number.isNaN(sec) || !Number.isFinite(sec)) return '00:00';
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

function getEqColor(idx: number, total: number): string {
  const ratio = idx / Math.max(1, total - 1);
  if (ratio < 0.35) return 'from-[#5b21b6] to-[#7c3aed]';
  if (ratio < 0.68) return 'from-[#9333ea] to-[#e11d48]';
  return 'from-[#e11d48] to-[#f97316]';
}

export function ModernPlayer({ mode, onChangeMode }: ModernPlayerProps) {
  const {
    tracks,
    playlists,
    queuedTracks,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isShuffle,
    repeatMode,
    sortOrder,
    volume,
    setVolume,
    toggleSortOrder,
    refreshTracks,
    playTrack,
    playTrackList,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    toggleShuffle,
    cycleRepeat,
    removeFromQueue,
    clearQueue,
    createPlaylist,
  } = usePlayer();

  const [view, setView] = useState<'player' | 'songs'>('player');
  const [listFilter, setListFilter] = useState<'all' | 'queue' | number>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showVolume, setShowVolume] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2400);
  };

  const trackMap = useMemo(() => {
    const map = new Map<number, TrackItem>();
    tracks.forEach((t) => {
      if (t.id !== undefined) map.set(t.id, t);
    });
    return map;
  }, [tracks]);

  const activePlaylist = useMemo(() => {
    if (typeof listFilter !== 'number') return null;
    return playlists.find((p) => p.id === listFilter) ?? null;
  }, [listFilter, playlists]);

  const baseList = useMemo(() => {
    if (listFilter === 'queue') return queuedTracks;
    if (activePlaylist) {
      return activePlaylist.trackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is TrackItem => Boolean(t));
    }
    return tracks;
  }, [listFilter, queuedTracks, activePlaylist, trackMap, tracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [baseList, searchQuery]);

  const upNextTracks = useMemo(() => {
    if (queuedTracks.length > 0) return queuedTracks.slice(0, 2);
    if (tracks.length === 0) return [];
    if (!currentTrack) return tracks.slice(0, 2);
    const idx = tracks.findIndex((t) => t.id === currentTrack.id);
    if (idx === -1) return tracks.slice(0, 2);
    const after = tracks.slice(idx + 1, idx + 3);
    if (after.length < 2) {
      return [...after, ...tracks.slice(0, 2 - after.length)].filter(
        (t) => t.id !== currentTrack.id
      );
    }
    return after;
  }, [queuedTracks, tracks, currentTrack]);

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    showNotice(`Mengimpor ${files.length} file...`);
    try {
      const count = await importAudioFiles(files);
      await refreshTracks();
      showNotice(`Berhasil menambah ${count} lagu!`);
    } catch {
      showNotice('Gagal mengimpor sebagian file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleQuickNewPlaylist = async () => {
    const name = window.prompt('Nama playlist baru:');
    if (!name || !name.trim()) return;
    const id = await createPlaylist(name.trim());
    if (id !== undefined) {
      setListFilter(id);
      showNotice(`Playlist "${name.trim()}" dibuat.`);
    }
  };

  return (
    <div className="relative w-full max-w-[390px] h-[720px] max-h-[86dvh] rounded-[32px] bg-[#141419] border border-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col text-white">
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-fuchsia-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-0 w-60 h-60 rounded-full bg-rose-600/10 blur-3xl" />

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* TOP BAR */}
      <div className="relative z-10 px-5 pt-4 pb-2 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setView(view === 'player' ? 'songs' : 'player')}
          className="h-9 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-neutral-200 flex items-center gap-1.5 transition-colors"
        >
          {view === 'songs' ? (
            <>
              <span>←</span>
              <span>Player</span>
            </>
          ) : (
            <>
              <span>☰</span>
              <span>Playlists</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import MP3"
            className="h-9 w-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-sm text-neutral-200 transition-colors"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setShowVolume((prev) => !prev)}
            title="Volume"
            className={`h-9 w-9 rounded-full flex items-center justify-center text-sm transition-colors ${
              showVolume
                ? 'bg-rose-500/25 text-rose-300'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-neutral-200'
            }`}
          >
            {volume === 0 ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('ipod')}
            title="Ganti ke iPod Classic"
            className="h-9 px-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-semibold text-neutral-200 transition-colors"
          >
            iPod
          </button>
        </div>
      </div>

      {/* PANEL VOLUME */}
      {showVolume && (
        <div className="relative z-20 mx-5 mb-2 px-3.5 py-2.5 rounded-2xl bg-white/[0.07] border border-white/10 flex items-center gap-3">
          <span className="text-[11px] text-neutral-400 w-8">
            {Math.round(volume * 100)}%
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1 accent-rose-500 cursor-pointer"
          />
        </div>
      )}

      {statusNotice && (
        <div className="relative z-20 mx-5 mb-2 px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs text-center font-medium">
          {statusNotice}
        </div>
      )}

      {/* ==================== TAMPILAN PLAYER ==================== */}
      {view === 'player' && (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-5 pb-4 overflow-y-auto">
          <div className="text-center mt-1 px-2">
            <h1 className="text-[17px] font-bold tracking-tight truncate text-white">
              {currentTrack ? currentTrack.title : 'Belum Ada Lagu Diputar'}
            </h1>
            <p className="text-xs text-neutral-400 truncate mt-0.5">
              {currentTrack ? currentTrack.artist : 'Klik + atau Playlists untuk memilih lagu'}
            </p>
          </div>

          {/* CENTERPIECE: MODERN atau VINYL */}
          <div className="my-4 flex items-center justify-center">
            {mode === 'modern' ? (
              <div className="relative flex items-center justify-center">
                <div
                  className={`absolute inset-0 rounded-full bg-gradient-to-tr from-fuchsia-600/50 via-rose-500/45 to-amber-400/35 blur-2xl transition-opacity duration-500 ${
                    isPlaying ? 'opacity-90 scale-105' : 'opacity-45 scale-95'
                  }`}
                />
                <div className="relative w-48 h-48 rounded-full p-[3px] bg-gradient-to-tr from-purple-500 via-pink-400 to-amber-300 shadow-[0_0_35px_rgba(232,121,249,0.35)]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-[#1e1e26] flex items-center justify-center">
                    {currentTrack?.coverUrl ? (
                      <img
                        src={currentTrack.coverUrl}
                        alt={currentTrack.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-5xl text-neutral-500">♫</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative flex items-center justify-center py-1">
                <div className="absolute w-52 h-52 rounded-full bg-rose-500/20 blur-2xl" />
                <div
                  style={{
                    background:
                      'repeating-radial-gradient(circle at center, #18181d 0px, #18181d 2px, #25252e 3px, #111116 4px)',
                    animationPlayState: isPlaying ? 'running' : 'paused',
                  }}
                  className="relative w-52 h-52 rounded-full border-[4px] border-neutral-800 shadow-[0_14px_40px_rgba(0,0,0,0.85)] flex items-center justify-center animate-vinyl-spin"
                >
                  <div className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_45deg,transparent_0deg,rgba(255,255,255,0.11)_40deg,transparent_85deg,transparent_180deg,rgba(255,255,255,0.09)_220deg,transparent_270deg)]" />
                  <div className="relative w-20 h-20 rounded-full overflow-hidden border-[3px] border-rose-500/70 bg-neutral-900 shadow-inner flex items-center justify-center">
                    {currentTrack?.coverUrl ? (
                      <img
                        src={currentTrack.coverUrl}
                        alt={currentTrack.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl text-neutral-400">♫</span>
                    )}
                    <div className="absolute w-3.5 h-3.5 rounded-full bg-[#141419] border border-neutral-500" />
                  </div>
                </div>

                <div
                  className={`pointer-events-none absolute -top-1 -right-4 origin-top-right transition-transform duration-500 ease-out ${
                    isPlaying ? 'rotate-[22deg]' : 'rotate-[-4deg]'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-neutral-400 to-neutral-700 border border-neutral-300/40 shadow-md ml-auto" />
                  <div className="w-1.5 h-24 bg-gradient-to-b from-neutral-300 to-neutral-500 rounded-full mx-auto -mt-2 rotate-[12deg] origin-top shadow" />
                  <div className="w-3.5 h-5 bg-rose-500 rounded-sm mx-auto -mt-1 -ml-1 rotate-[20deg] shadow-md" />
                </div>
              </div>
            )}
          </div>

          {/* EQUALIZER */}
          <div className="h-14 flex items-end justify-between gap-[3px] px-1 my-1">
            {EQ_BARS.map((bar, idx) => (
              <div key={idx} className="flex-1 h-full flex items-end justify-center">
                <div
                  style={
                    {
                      height: `${isPlaying ? bar.maxH : Math.max(14, bar.maxH * 0.28)}%`,
                      '--eq-dur': bar.dur,
                      '--eq-delay': bar.delay,
                      animationPlayState: isPlaying ? 'running' : 'paused',
                    } as React.CSSProperties
                  }
                  className={`w-full rounded-t-[2px] bg-gradient-to-t ${getEqColor(
                    idx,
                    EQ_BARS.length
                  )} opacity-85 ${isPlaying ? 'animate-eq-bar' : 'transition-all duration-300'}`}
                />
              </div>
            ))}
          </div>

          {/* PROGRESS BAR */}
          <div className="mt-2">
            <div
              onClick={(e) => {
                if (duration <= 0) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(
                  0,
                  Math.min(1, (e.clientX - rect.left) / rect.width)
                );
                seek(ratio * duration);
              }}
              className="relative h-2 w-full rounded-full bg-white/10 cursor-pointer flex items-center"
            >
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#5b21b6] via-[#c026d3] to-[#f43f5e]"
              />
              <div
                style={{ left: `${progressPercent}%` }}
                className="absolute -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-[3px] border-[#e11d48] shadow-[0_0_10px_rgba(244,63,94,0.8)]"
              />
            </div>
            <div className="flex justify-between text-[11px] font-medium text-neutral-400 mt-1.5">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* KONTROL */}
          <div className="my-3 flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={toggleShuffle}
              className={`text-xs font-bold px-2 py-1 rounded-lg transition-colors ${
                isShuffle
                  ? 'text-rose-400 bg-rose-500/15'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              SHF
            </button>
            <button
              type="button"
              onClick={prevTrack}
              aria-label="Previous"
              className="w-10 h-10 rounded-full bg-[#5b21b6] hover:bg-[#6d28d9] active:scale-95 text-white flex items-center justify-center text-xs shadow-lg shadow-purple-900/40 transition-all"
            >
              ⏮
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Play or Pause"
              className="w-14 h-14 rounded-full bg-gradient-to-tr from-[#e11d48] to-[#f43f5e] hover:brightness-110 active:scale-95 text-white flex items-center justify-center text-lg shadow-[0_0_24px_rgba(225,29,72,0.55)] transition-all"
            >
              {isPlaying ? '❚❚' : '▶'}
            </button>
            <button
              type="button"
              onClick={nextTrack}
              aria-label="Next"
              className="w-10 h-10 rounded-full bg-[#5b21b6] hover:bg-[#6d28d9] active:scale-95 text-white flex items-center justify-center text-xs shadow-lg shadow-purple-900/40 transition-all"
            >
              ⏭
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              className={`text-xs font-bold px-2 py-1 rounded-lg transition-colors ${
                repeatMode !== 'off'
                  ? 'text-rose-400 bg-rose-500/15'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              {repeatMode === 'one' ? 'RPT1' : repeatMode === 'all' ? 'RPT' : 'OFF'}
            </button>
          </div>

          {/* MINI UP NEXT / PLAYLISTS */}
          <div className="pt-2 border-t border-white/[0.07]">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                  {queuedTracks.length > 0 ? 'Up Next (Queue)' : 'Playlists'}
                </p>
                <button
                  type="button"
                  onClick={() => setView('songs')}
                  className="text-sm font-bold text-white hover:text-rose-400 flex items-center gap-1 transition-colors"
                >
                  <span>
                    {activePlaylist ? activePlaylist.name : `All songs (${tracks.length})`}
                  </span>
                  <span className="text-xs">▾</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setView('songs')}
                className="text-[11px] font-semibold text-neutral-400 hover:text-white px-2.5 py-1 rounded-full bg-white/[0.06]"
              >
                🔍 Cari
              </button>
            </div>

            {tracks.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-rose-300 transition-colors"
              >
                + Import File MP3 ke Library
              </button>
            ) : (
              <div className="space-y-1.5">
                {upNextTracks.map((track, idx) => (
                  <button
                    key={`${track.id}-${idx}`}
                    type="button"
                    onClick={() => playTrack(track)}
                    className="w-full flex items-center gap-3 p-1.5 rounded-xl hover:bg-white/[0.06] text-left transition-colors"
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-neutral-800 shrink-0 flex items-center justify-center">
                      {track.coverUrl ? (
                        <img
                          src={track.coverUrl}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm text-neutral-500">♫</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white truncate">
                        {track.title}
                      </p>
                      <p className="text-[11px] text-neutral-400 truncate">
                        {track.artist}
                      </p>
                    </div>
                    <span className="w-7 h-7 rounded-full bg-white/[0.08] flex items-center justify-center text-[10px] text-neutral-300 shrink-0">
                      ▶
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAMPILAN ALL SONGS, PLAYLIST & QUEUE ==================== */}
      {view === 'songs' && (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col px-5 pb-4">
          {/* Chip Filter: All Songs | Queue | Playlists | + New */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 shrink-0 no-scrollbar">
            <button
              type="button"
              onClick={() => setListFilter('all')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 transition-colors ${
                listFilter === 'all'
                  ? 'bg-rose-600 text-white'
                  : 'bg-white/[0.07] text-neutral-300 hover:bg-white/[0.12]'
              }`}
            >
              All ({tracks.length})
            </button>
            <button
              type="button"
              onClick={() => setListFilter('queue')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 transition-colors ${
                listFilter === 'queue'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white/[0.07] text-neutral-300 hover:bg-white/[0.12]'
              }`}
            >
              Queue ({queuedTracks.length})
            </button>
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => pl.id !== undefined && setListFilter(pl.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 transition-colors ${
                  listFilter === pl.id
                    ? 'bg-rose-600 text-white'
                    : 'bg-white/[0.07] text-neutral-300 hover:bg-white/[0.12]'
                }`}
              >
                {pl.name} ({pl.trackIds.length})
              </button>
            ))}
            <button
              type="button"
              onClick={handleQuickNewPlaylist}
              className="px-3 py-1 rounded-full border border-white/20 text-[11px] font-semibold text-neutral-200 hover:bg-white/10 shrink-0"
            >
              + Playlist
            </button>
          </div>

          <div className="flex items-center justify-between mb-2.5 shrink-0">
            <h2 className="text-base font-bold text-white truncate">
              {listFilter === 'queue'
                ? 'Antrian (Queue)'
                : activePlaylist
                ? activePlaylist.name
                : 'All songs'}
            </h2>
            <div className="flex items-center gap-1.5 shrink-0">
              {listFilter === 'queue' && queuedTracks.length > 0 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.07] text-[11px] font-semibold text-neutral-300"
                >
                  Clear
                </button>
              )}
              {activePlaylist && filteredTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTrackList(filteredTracks);
                    setView('player');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-[11px] font-bold text-white"
                >
                  ▶ Play All
                </button>
              )}
              {listFilter !== 'queue' && (
                <button
                  type="button"
                  onClick={toggleSortOrder}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-[11px] font-bold text-rose-300"
                >
                  {sortOrder === 'az' ? 'A–Z ▾' : 'Z–A ▴'}
                </button>
              )}
            </div>
          </div>

          {/* SEARCH BAR */}
          <div className="relative mb-3 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul lagu atau artis..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-white/[0.07] border border-white/10 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-rose-500/70 select-text"
            />
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-neutral-500">
              🔍
            </span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>

          {/* DAFTAR LAGU */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
            {filteredTracks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-neutral-400 gap-2 px-4">
                <p className="text-xs">
                  {listFilter === 'queue'
                    ? 'Antrian masih kosong. Klik ⋮ pada lagu untuk tambah ke Queue.'
                    : activePlaylist
                    ? 'Playlist masih kosong. Klik ⋮ pada lagu di All Songs untuk menambahkannya.'
                    : tracks.length === 0
                    ? 'Library masih kosong.'
                    : `Tidak ditemukan lagu untuk "${searchQuery}".`}
                </p>
              </div>
            ) : (
              filteredTracks.map((track, idx) => {
                const isCurrent = track.id === currentTrack?.id;
                return (
                  <div
                    key={`${track.id}-${idx}`}
                    onClick={() => {
                      if (listFilter === 'queue') {
                        removeFromQueue(idx);
                      }
                      playTrack(track);
                      setView('player');
                    }}
                    className={`rounded-2xl p-2.5 cursor-pointer transition-colors ${
                      isCurrent
                        ? 'bg-white/[0.09] border border-white/10'
                        : 'hover:bg-white/[0.05] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full overflow-hidden bg-neutral-800 shrink-0 flex items-center justify-center ring-1 ring-white/10">
                        {track.coverUrl ? (
                          <img
                            src={track.coverUrl}
                            alt={track.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-sm text-neutral-500">♫</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-semibold truncate ${
                            isCurrent ? 'text-rose-300' : 'text-white'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="text-[11px] text-neutral-400 truncate">
                          {track.artist}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {listFilter === 'queue' ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromQueue(idx);
                            }}
                            title="Hapus dari antrian"
                            className="w-7 h-7 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white text-xs flex items-center justify-center"
                          >
                            ✕
                          </button>
                        ) : (
                          <TrackActionMenu
                            track={track}
                            activePlaylistId={activePlaylist?.id ?? null}
                            onNotify={showNotice}
                          />
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isCurrent) togglePlay();
                            else playTrack(track);
                          }}
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] transition-colors ${
                            isCurrent
                              ? 'bg-[#e11d48] text-white shadow-md shadow-rose-600/40'
                              : 'bg-white/[0.08] text-neutral-300 hover:bg-white/[0.15]'
                          }`}
                        >
                          {isCurrent && isPlaying ? '❚❚' : '▶'}
                        </button>
                      </div>
                    </div>

                    {isCurrent && listFilter !== 'queue' && (
                      <div className="mt-2.5 px-1">
                        <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            style={{ width: `${progressPercent}%` }}
                            className="h-full bg-gradient-to-r from-purple-500 to-rose-500"
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-neutral-400 mt-1">
                          <span>{formatTime(currentTime)}</span>
                          <span>{formatTime(duration)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}