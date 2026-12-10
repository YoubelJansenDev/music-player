'use client';

import React, { useMemo, useRef, useState } from 'react';
import { usePlayer, type TrackItem } from '@/context/PlayerContext';
import { importAudioFiles } from '@/lib/importTracks';
import { TrackActionMenu } from './TrackActionMenu';

type DesktopNav =
  | { type: 'home' }
  | { type: 'library' }
  | { type: 'playlist'; playlistId: number };

function formatTime(sec: number): string {
  if (!sec || Number.isNaN(sec) || !Number.isFinite(sec)) return '00:00';
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

function formatTotalMins(list: TrackItem[]): string {
  const totalSec = list.reduce((sum, t) => sum + (t.duration || 0), 0);
  const mins = Math.round(totalSec / 60);
  return `${mins} mins`;
}

export function DesktopPlayer() {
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
    renamePlaylist,
    deletePlaylist,
  } = usePlayer();

  const [nav, setNav] = useState<DesktopNav>({ type: 'home' });
  const [rightTab, setRightTab] = useState<'suggestions' | 'queue'>('suggestions');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllSongs, setShowAllSongs] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Modal buat / edit playlist
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);
  const [newPlName, setNewPlName] = useState('');
  const [editingPlaylist, setEditingPlaylist] = useState(false);
  const [editPlName, setEditPlName] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2500);
  };

  const trackMap = useMemo(() => {
    const map = new Map<number, TrackItem>();
    tracks.forEach((t) => {
      if (t.id !== undefined) map.set(t.id, t);
    });
    return map;
  }, [tracks]);

  const activePlaylist = useMemo(() => {
    if (nav.type !== 'playlist') return null;
    return playlists.find((p) => p.id === nav.playlistId) ?? null;
  }, [nav, playlists]);

  const baseDisplayedTracks = useMemo(() => {
    if (activePlaylist) {
      return activePlaylist.trackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is TrackItem => Boolean(t));
    }
    return tracks;
  }, [activePlaylist, trackMap, tracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return baseDisplayedTracks;
    return baseDisplayedTracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [baseDisplayedTracks, searchQuery]);

  // 5 lagu utama untuk baris kartu kotak (seperti tampilan High Distortion di foto)
  const featuredTracks = useMemo(() => {
    return filteredTracks.slice(0, 5);
  }, [filteredTracks]);

  // Suggestions: ambil lagu lain dari library (deterministik agar aman saat SSR)
  const suggestions = useMemo(() => {
    const activeIds = new Set(baseDisplayedTracks.slice(0, 8).map((t) => t.id));
    const others = tracks.filter(
      (t) => t.id !== currentTrack?.id && !activeIds.has(t.id)
    );
    const pool = others.length >= 5 ? others : tracks.filter((t) => t.id !== currentTrack?.id);
    return pool.slice(0, 6);
  }, [tracks, baseDisplayedTracks, currentTrack?.id]);

  const visibleSongList = showAllSongs ? filteredTracks : filteredTracks.slice(0, 8);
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

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlName.trim()) return;
    const id = await createPlaylist(newPlName.trim());
    setNewPlName('');
    setCreatingPlaylist(false);
    if (id !== undefined) {
      setNav({ type: 'playlist', playlistId: id });
      showNotice('Playlist baru berhasil dibuat!');
    }
  };

  const handleSaveEditPlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlaylist?.id || !editPlName.trim()) return;
    await renamePlaylist(activePlaylist.id, editPlName.trim());
    setEditingPlaylist(false);
    showNotice('Nama playlist diperbarui.');
  };

  const handleDeleteCurrentPlaylist = async () => {
    if (!activePlaylist?.id) return;
    if (!window.confirm(`Hapus playlist "${activePlaylist.name}"? (Lagu tidak ikut terhapus)`)) {
      return;
    }
    await deletePlaylist(activePlaylist.id);
    setEditingPlaylist(false);
    setNav({ type: 'home' });
    showNotice('Playlist dihapus.');
  };

  const heroTitle = activePlaylist
    ? activePlaylist.name
    : nav.type === 'library'
    ? 'Your Library'
    : 'All Music';

  return (
    <div className="relative w-full max-w-[1160px] h-[720px] max-h-[86dvh] rounded-[24px] bg-[#0b0b11] border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col text-white">
      {/* Glow ungu-pink lembut di bagian bawah seperti desain referensi */}
      <div className="pointer-events-none absolute -bottom-24 left-1/3 w-[520px] h-[280px] rounded-full bg-gradient-to-tr from-indigo-700/30 via-fuchsia-600/25 to-rose-500/25 blur-3xl" />

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Toast Notifikasi */}
      {notice && (
        <div className="absolute top-4 right-6 z-40 px-4 py-2 rounded-full bg-[#1e1e2c]/95 border border-rose-500/40 text-xs font-semibold text-rose-200 shadow-lg">
          {notice}
        </div>
      )}

      {/* AREA UTAMA: SIDEBAR + KONTEN */}
      <div className="relative z-10 flex-1 min-h-0 flex overflow-hidden">
        {/* ==================== SIDEBAR KIRI ==================== */}
        <aside className="w-[225px] shrink-0 bg-[#09090e]/90 border-r border-white/[0.06] flex flex-col justify-between py-6 px-4 overflow-y-auto">
          <div className="space-y-6">
            {/* Logo Waveform + Music */}
            <div className="flex items-center gap-2.5 px-2">
              <div className="flex items-end gap-[2px] h-5">
                <span className="w-[2.5px] h-2 rounded-full bg-rose-500/70" />
                <span className="w-[2.5px] h-4 rounded-full bg-rose-500" />
                <span className="w-[2.5px] h-5 rounded-full bg-pink-400" />
                <span className="w-[2.5px] h-3 rounded-full bg-rose-500" />
                <span className="w-[2.5px] h-4 rounded-full bg-rose-400/80" />
              </div>
              <span className="text-[15px] font-bold tracking-tight text-rose-400">
                Music
              </span>
            </div>

            {/* Navigasi Utama */}
            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setNav({ type: 'home' });
                  setShowAllSongs(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                  nav.type === 'home'
                    ? 'text-white bg-white/[0.07]'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setNav({ type: 'library' });
                  setShowAllSongs(true);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold transition-colors ${
                  nav.type === 'library'
                    ? 'text-white bg-white/[0.07]'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                Library
              </button>
              <button
                type="button"
                onClick={() => setRightTab('queue')}
                className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold text-neutral-400 hover:text-white hover:bg-white/[0.04] flex items-center justify-between transition-colors"
              >
                <span>Queue</span>
                {queuedTracks.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                    {queuedTracks.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full text-left px-3 py-2 rounded-xl text-[13px] font-semibold text-neutral-400 hover:text-white hover:bg-white/[0.04] transition-colors"
              >
                + Import MP3
              </button>
            </nav>

            {/* Daftar Playlist */}
            <div className="space-y-2">
              <p className="px-3 text-[10px] font-bold tracking-[0.14em] uppercase text-neutral-500">
                Playlist
              </p>

              <div className="space-y-1 max-h-[260px] overflow-y-auto pr-1">
                {playlists.length === 0 ? (
                  <p className="px-3 py-2 text-[11px] text-neutral-500 leading-relaxed">
                    Belum ada playlist. Klik tombol di bawah untuk membuat.
                  </p>
                ) : (
                  playlists.map((pl) => {
                    const isActive =
                      nav.type === 'playlist' && nav.playlistId === pl.id;
                    const plTracks = pl.trackIds
                      .map((id) => trackMap.get(id))
                      .filter((t): t is TrackItem => Boolean(t));
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => {
                          if (pl.id !== undefined) {
                            setNav({ type: 'playlist', playlistId: pl.id });
                            setShowAllSongs(false);
                          }
                        }}
                        className={`relative w-full text-left px-3 py-2 rounded-xl transition-colors flex items-center justify-between ${
                          isActive
                            ? 'bg-white/[0.06] text-white'
                            : 'text-neutral-400 hover:text-white hover:bg-white/[0.03]'
                        }`}
                      >
                        {isActive && (
                          <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-rose-500" />
                        )}
                        <div className="min-w-0 pr-2">
                          <p className="text-[12px] font-semibold truncate">
                            {pl.name}
                          </p>
                          <p className="text-[10px] text-neutral-500 truncate">
                            {plTracks.length} songs • {formatTotalMins(plTracks)}
                          </p>
                        </div>
                        {isActive && (
                          <span className="text-[11px] text-rose-400 shrink-0">ılı</span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Tombol + New Playlist */}
          <div className="pt-4">
            {creatingPlaylist ? (
              <form onSubmit={handleCreatePlaylist} className="space-y-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newPlName}
                  onChange={(e) => setNewPlName(e.target.value)}
                  placeholder="Nama playlist..."
                  className="w-full px-3 py-1.5 rounded-full bg-white/[0.08] border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-rose-500 select-text"
                />
                <div className="flex gap-1.5">
                  <button
                    type="submit"
                    className="flex-1 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-[11px] font-bold text-white"
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingPlaylist(false);
                      setNewPlName('');
                    }}
                    className="px-3 py-1 rounded-full bg-white/[0.08] text-[11px] text-neutral-300"
                  >
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setCreatingPlaylist(true)}
                className="w-full py-2 rounded-full border border-white/15 hover:border-white/35 hover:bg-white/[0.05] text-xs font-semibold text-neutral-200 transition-colors"
              >
                + New Playlist
              </button>
            )}
          </div>
        </aside>

        {/* ==================== KONTEN KANAN ==================== */}
        <section className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* Header Pencarian Atas */}
          <div className="px-7 pt-5 pb-4 flex items-center justify-between gap-4 shrink-0">
            <div className="relative flex-1 max-w-[480px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search song, artists, albums..."
                className="w-full pl-4 pr-10 py-2 rounded-full bg-white/[0.06] border border-white/[0.07] text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-rose-500/60 select-text"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white"
                >
                  ✕
                </button>
              ) : (
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-neutral-500">
                  🔍
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleSortOrder}
                className="px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-neutral-200 transition-colors"
              >
                Sort: {sortOrder === 'az' ? 'A–Z' : 'Z–A'}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 rounded-full bg-rose-600/90 hover:bg-rose-500 text-[11px] font-bold text-white transition-colors"
              >
                + Import MP3
              </button>
            </div>
          </div>

          {/* Area Scroll Konten */}
          <div className="flex-1 min-h-0 overflow-y-auto px-7 pb-6">
            {/* Hero Title + Stats + Tombol Edit Playlist */}
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-5">
              <div className="flex flex-wrap items-baseline gap-4 min-w-0">
                <h1 className="text-4xl font-bold tracking-tight text-white truncate max-w-[520px]">
                  {heroTitle}
                </h1>
                <span className="text-xs text-neutral-400 font-medium">
                  {filteredTracks.length} songs • {formatTotalMins(filteredTracks)}
                </span>
              </div>

              {activePlaylist ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditPlName(activePlaylist.name);
                    setEditingPlaylist((prev) => !prev);
                  }}
                  className="px-4 py-1.5 rounded-full border border-white/20 hover:border-white/40 hover:bg-white/[0.06] text-xs font-semibold text-neutral-200 transition-colors"
                >
                  Edit Playlist
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreatingPlaylist(true)}
                  className="px-4 py-1.5 rounded-full border border-white/20 hover:border-white/40 hover:bg-white/[0.06] text-xs font-semibold text-neutral-200 transition-colors"
                >
                  + New Playlist
                </button>
              )}
            </div>

            {/* Panel Inline Edit Playlist */}
            {activePlaylist && editingPlaylist && (
              <form
                onSubmit={handleSaveEditPlaylist}
                className="mb-5 p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 flex flex-wrap items-center gap-2.5"
              >
                <input
                  type="text"
                  value={editPlName}
                  onChange={(e) => setEditPlName(e.target.value)}
                  className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white focus:outline-none focus:border-rose-500 select-text"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
                >
                  Simpan Nama
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCurrentPlaylist}
                  className="px-3.5 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-xs font-semibold text-red-300"
                >
                  Hapus Playlist
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPlaylist(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 text-xs text-neutral-300"
                >
                  Tutup
                </button>
              </form>
            )}

            {/* Baris Kartu Featured + Tombol Play All Music */}
            {filteredTracks.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-4 mb-7">
                {featuredTracks.map((track) => {
                  const isCurrent = track.id === currentTrack?.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => playTrack(track)}
                      className="group text-left min-w-0"
                    >
                      <div
                        className={`relative aspect-square rounded-xl overflow-hidden bg-neutral-900 mb-2 ring-1 transition-all ${
                          isCurrent
                            ? 'ring-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
                            : 'ring-white/10 group-hover:ring-white/30'
                        }`}
                      >
                        {track.coverUrl ? (
                          <img
                            src={track.coverUrl}
                            alt={track.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-3xl text-neutral-600">
                            ♫
                          </div>
                        )}
                        <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <span className="w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs shadow-lg">
                            ▶
                          </span>
                        </div>
                      </div>
                      <p className="text-xs font-semibold text-white truncate">
                        {track.title}
                      </p>
                      <p className="text-[10px] text-neutral-400 truncate mt-0.5">
                        {track.artist}
                      </p>
                    </button>
                  );
                })}

                {/* Kartu Bulat "Play All Music" */}
                <button
                  type="button"
                  onClick={() => {
                    playTrackList(filteredTracks);
                    showNotice(`Memutar ${filteredTracks.length} lagu.`);
                  }}
                  className="group text-center flex flex-col items-center min-w-0"
                >
                  <div className="w-full aspect-square rounded-full bg-gradient-to-br from-[#2a1525] via-[#1a1019] to-[#120d16] border border-white/10 group-hover:border-rose-500/50 flex items-center justify-center mb-2 shadow-inner transition-all">
                    <div className="w-16 h-16 rounded-full bg-rose-500/15 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#e11d48] to-[#fb7185] text-white flex items-center justify-center text-xs shadow-[0_0_20px_rgba(225,29,72,0.6)]">
                        ▶
                      </span>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-neutral-200 group-hover:text-white truncate">
                    Play All Music
                  </p>
                </button>
              </div>
            )}

            {/* ==================== GRID 2 KOLOM: ALL SONGS & SUGGESTIONS/QUEUE ==================== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
              {/* Kolom Kiri: All Songs / Lagu Playlist */}
              <div className="lg:col-span-7 min-w-0">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold text-white">
                    {activePlaylist ? 'Playlist Songs' : 'All Songs'}
                  </h2>
                  {filteredTracks.length > 8 && (
                    <button
                      type="button"
                      onClick={() => setShowAllSongs((prev) => !prev)}
                      className="px-3.5 py-1 rounded-full border border-white/15 hover:border-white/35 text-[11px] font-semibold text-neutral-300 transition-colors"
                    >
                      {showAllSongs ? 'Show Less' : `Show All (${filteredTracks.length})`}
                    </button>
                  )}
                </div>

                {filteredTracks.length === 0 ? (
                  <div className="py-10 px-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center space-y-2.5">
                    <p className="text-xs text-neutral-400">
                      {activePlaylist
                        ? 'Playlist ini masih kosong. Tambahkan lagu lewat tombol ⋮ di lagu mana saja.'
                        : tracks.length === 0
                        ? 'Belum ada file MP3 di library.'
                        : `Tidak ditemukan hasil untuk "${searchQuery}".`}
                    </p>
                    {tracks.length === 0 && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 rounded-full bg-rose-600 text-xs font-bold text-white"
                      >
                        + Import MP3
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {visibleSongList.map((track) => {
                      const isCurrent = track.id === currentTrack?.id;
                      return (
                        <div
                          key={track.id}
                          onClick={() => playTrack(track)}
                          className={`group px-2.5 py-2 rounded-xl flex items-center gap-3 cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-white/[0.09] border border-white/10'
                              : 'hover:bg-white/[0.05] border border-transparent'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-800 shrink-0 flex items-center justify-center">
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
                                isCurrent ? 'text-rose-400' : 'text-white'
                              }`}
                            >
                              {isCurrent && isPlaying ? '♪ ' : ''}
                              {track.title}
                            </p>
                            <p className="text-[11px] text-neutral-400 truncate">
                              {track.artist}
                            </p>
                          </div>
                          <span className="text-[11px] text-neutral-500 tabular-nums shrink-0">
                            {formatTime(track.duration)}
                          </span>
                          <TrackActionMenu
                            track={track}
                            activePlaylistId={activePlaylist?.id ?? null}
                            onNotify={showNotice}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Kolom Kanan: Suggestions & Queue */}
              <div className="lg:col-span-5 min-w-0">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setRightTab('suggestions')}
                      className={`text-base font-bold transition-colors ${
                        rightTab === 'suggestions'
                          ? 'text-white'
                          : 'text-neutral-500 hover:text-neutral-300'
                      }`}
                    >
                      Suggestions
                    </button>
                    <button
                      type="button"
                      onClick={() => setRightTab('queue')}
                      className={`text-base font-bold transition-colors flex items-center gap-1.5 ${
                        rightTab === 'queue'
                          ? 'text-white'
                          : 'text-neutral-500 hover:text-neutral-300'
                      }`}
                    >
                      <span>Queue</span>
                      {queuedTracks.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px]">
                          {queuedTracks.length}
                        </span>
                      )}
                    </button>
                  </div>

                  {rightTab === 'queue' && queuedTracks.length > 0 && (
                    <button
                      type="button"
                      onClick={clearQueue}
                      className="text-[11px] text-neutral-400 hover:text-rose-300 font-semibold"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {rightTab === 'suggestions' ? (
                  <div className="space-y-1">
                    {suggestions.length === 0 ? (
                      <p className="text-xs text-neutral-500 py-4">
                        Belum ada saran lagu.
                      </p>
                    ) : (
                      suggestions.map((track) => (
                        <div
                          key={track.id}
                          onClick={() => playTrack(track)}
                          className="px-2.5 py-2 rounded-xl hover:bg-white/[0.05] flex items-center gap-3 cursor-pointer transition-colors"
                        >
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-800 shrink-0 flex items-center justify-center">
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
                          <span className="text-[11px] text-neutral-500 tabular-nums shrink-0">
                            {formatTime(track.duration)}
                          </span>
                          <TrackActionMenu track={track} onNotify={showNotice} />
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {queuedTracks.length === 0 ? (
                      <div className="py-8 px-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] text-center">
                        <p className="text-xs text-neutral-400">
                          Antrian kosong. Klik tombol <span className="font-bold text-white">⋮</span> pada lagu lalu pilih <span className="text-rose-300">Play Next</span> atau <span className="text-purple-300">Add to Queue</span>.
                        </p>
                      </div>
                    ) : (
                      queuedTracks.map((track, idx) => (
                        <div
                          key={`${track.id}-${idx}`}
                          onClick={() => {
                            removeFromQueue(idx);
                            playTrack(track);
                          }}
                          className="px-2.5 py-2 rounded-xl hover:bg-white/[0.05] flex items-center gap-3 cursor-pointer transition-colors"
                        >
                          <span className="text-[10px] font-bold text-neutral-500 w-4 text-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-neutral-800 shrink-0 flex items-center justify-center">
                            {track.coverUrl ? (
                              <img
                                src={track.coverUrl}
                                alt={track.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-xs text-neutral-500">♫</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-white truncate">
                              {track.title}
                            </p>
                            <p className="text-[10px] text-neutral-400 truncate">
                              {track.artist}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromQueue(idx);
                            }}
                            title="Hapus dari antrian"
                            className="w-6 h-6 rounded-full hover:bg-white/10 text-neutral-500 hover:text-white text-[10px]"
                          >
                            ✕
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ==================== BOTTOM GLASS PLAYER BAR ==================== */}
      <footer className="relative z-20 h-[74px] shrink-0 bg-white/[0.08] backdrop-blur-2xl border-t border-white/10 px-6 flex items-center gap-5">
        {/* Lagu Aktif */}
        <div className="w-[220px] shrink-0 flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-lg overflow-hidden bg-neutral-800 shrink-0 flex items-center justify-center ring-1 ring-white/10">
            {currentTrack?.coverUrl ? (
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-neutral-500">♫</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">
              {currentTrack ? currentTrack.title : 'Belum ada lagu'}
            </p>
            <p className="text-[11px] text-neutral-400 truncate">
              {currentTrack ? currentTrack.artist : 'Pilih lagu untuk diputar'}
            </p>
          </div>
        </div>

        {/* Kontrol Pemutaran */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={prevTrack}
            aria-label="Previous"
            className="text-neutral-300 hover:text-white text-xs p-1.5 transition-colors"
          >
            ⏮
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play or Pause"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center text-sm shadow transition-all"
          >
            {isPlaying ? '❚❚' : '▶'}
          </button>
          <button
            type="button"
            onClick={nextTrack}
            aria-label="Next"
            className="text-neutral-300 hover:text-white text-xs p-1.5 transition-colors"
          >
            ⏭
          </button>
        </div>

        {/* Progress Bar */}
        <div className="flex-1 flex items-center gap-3 min-w-0">
          <span className="text-[11px] text-neutral-300 tabular-nums shrink-0">
            {formatTime(currentTime)}
          </span>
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
            className="flex-1 h-1.5 rounded-full bg-white/20 cursor-pointer overflow-hidden"
          >
            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full bg-white rounded-full transition-[width] duration-100"
            />
          </div>
          <span className="text-[11px] text-neutral-300 tabular-nums shrink-0">
            {formatTime(duration)}
          </span>
        </div>

        {/* Shuffle, Repeat, Volume */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleShuffle}
            className={`text-[11px] font-bold px-2 py-1 rounded-lg transition-colors ${
              isShuffle ? 'text-rose-300 bg-rose-500/20' : 'text-neutral-400 hover:text-white'
            }`}
          >
            SHF
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            className={`text-[11px] font-bold px-2 py-1 rounded-lg transition-colors ${
              repeatMode !== 'off'
                ? 'text-rose-300 bg-rose-500/20'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? 'RPT1' : repeatMode === 'all' ? 'RPT' : 'OFF'}
          </button>
          <div className="flex items-center gap-2 pl-1">
            <button
              type="button"
              onClick={() => setVolume(volume > 0 ? 0 : 0.8)}
              className="text-xs text-neutral-300 hover:text-white"
            >
              {volume === 0 ? '🔇' : '🔊'}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-20 accent-rose-500 cursor-pointer"
            />
          </div>
        </div>
      </footer>
    </div>
  );
}