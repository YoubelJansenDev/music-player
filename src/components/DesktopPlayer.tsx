'use client';

import React, { useMemo, useRef, useState } from 'react';
import { usePlayer, type TrackItem } from '@/context/PlayerContext';
import { useTheme } from '@/context/ThemeContext';
import { importAudioFiles } from '@/lib/importTracks';
import { TrackActionMenu } from './TrackActionMenu';
import {
  ClockIcon,
  CloseIcon,
  DiscIcon,
  HeartIcon,
  HomeIcon,
  ListMusicIcon,
  MusicNoteIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  PrevIcon,
  RepeatIcon,
  RepeatOneIcon,
  SearchIcon,
  ShuffleIcon,
  UploadIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from './Icons';

interface DesktopPlayerProps {
  onOpenVinyl: () => void;
}

type DesktopNav =
  | { type: 'home' }
  | { type: 'search' }
  | { type: 'playlist'; playlistId: number };

const FAVORITES_NAME = 'Lagu Favorit';

function formatTime(sec: number): string {
  if (!sec || Number.isNaN(sec) || !Number.isFinite(sec)) return '0:00';
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function DesktopPlayer({ onOpenVinyl }: DesktopPlayerProps) {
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
    addTrackToPlaylist,
    removeTrackFromPlaylist,
  } = usePlayer();

  const { colorMode, desktopBg } = useTheme();
  const isLight = colorMode === 'light';
  const hasCustomBg = desktopBg.type !== 'default';

  const [nav, setNav] = useState<DesktopNav>({ type: 'home' });
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllSongs, setShowAllSongs] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);
  const [newPlName, setNewPlName] = useState('');
  const [editingPlaylist, setEditingPlaylist] = useState(false);
  const [editPlName, setEditPlName] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2400);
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

  const favPlaylist = useMemo(
    () => playlists.find((p) => p.name.toLowerCase() === FAVORITES_NAME.toLowerCase()) ?? null,
    [playlists]
  );

  const isCurrentFavorite = useMemo(() => {
    if (!currentTrack?.id || !favPlaylist) return false;
    return favPlaylist.trackIds.includes(currentTrack.id);
  }, [currentTrack?.id, favPlaylist]);

  const handleToggleFavorite = async () => {
    if (!currentTrack?.id) return;
    if (!favPlaylist) {
      await createPlaylist(FAVORITES_NAME, currentTrack.id);
      showNotice('Ditambahkan ke Lagu Favorit.');
      return;
    }
    if (favPlaylist.id === undefined) return;
    if (favPlaylist.trackIds.includes(currentTrack.id)) {
      await removeTrackFromPlaylist(favPlaylist.id, currentTrack.id);
      showNotice('Dihapus dari Lagu Favorit.');
    } else {
      await addTrackToPlaylist(favPlaylist.id, currentTrack.id);
      showNotice('Ditambahkan ke Lagu Favorit.');
    }
  };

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

  const heroTrack = currentTrack ?? filteredTracks[0] ?? tracks[0] ?? null;

  // Daftar "Berikutnya" di panel kanan Antrean
  const upNextList = useMemo(() => {
    if (queuedTracks.length > 0) return queuedTracks;
    if (baseDisplayedTracks.length === 0) return [];
    const curIdx = currentTrack
      ? baseDisplayedTracks.findIndex((t) => t.id === currentTrack.id)
      : -1;
    if (curIdx === -1) return baseDisplayedTracks.slice(0, 6);
    const after = baseDisplayedTracks.slice(curIdx + 1, curIdx + 7);
    if (after.length < 6) {
      return [
        ...after,
        ...baseDisplayedTracks.slice(0, Math.min(curIdx, 6 - after.length)),
      ];
    }
    return after;
  }, [queuedTracks, baseDisplayedTracks, currentTrack]);

  const visibleTracks =
    showAllSongs || nav.type === 'search' || searchQuery.trim().length > 0
      ? filteredTracks
      : filteredTracks.slice(0, 12);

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
      showNotice('Playlist baru dibuat.');
    }
  };

  const handleSaveRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlaylist?.id || !editPlName.trim()) return;
    await renamePlaylist(activePlaylist.id, editPlName.trim());
    setEditingPlaylist(false);
    showNotice('Nama playlist diperbarui.');
  };

  const handleDeleteCurrentPlaylist = async () => {
    if (!activePlaylist?.id) return;
    if (!window.confirm(`Hapus playlist "${activePlaylist.name}"?`)) return;
    await deletePlaylist(activePlaylist.id);
    setEditingPlaylist(false);
    setNav({ type: 'home' });
    showNotice('Playlist dihapus.');
  };

  // Palet warna Nocturne Dark vs Light (dengan transparansi elegan jika memakai custom wallpaper)
  const shellClass = isLight
    ? hasCustomBg
      ? 'bg-[#FBF9F5]/82 backdrop-blur-xl border-[#E3D9C8] text-[#1D1B19]'
      : 'bg-[#FBF9F5] border-[#E6DDD0] text-[#1D1B19]'
    : hasCustomBg
    ? 'bg-[#121215]/80 backdrop-blur-xl border-white/12 text-[#F4EFE6]'
    : 'bg-[#121215] border-white/[0.08] text-[#F4EFE6]';

  const sidebarClass = isLight
    ? 'bg-[#F3EEE4]/85 border-[#E6DDD0]'
    : 'bg-[#161619]/90 border-white/[0.06]';

  const rightPanelClass = isLight
    ? 'bg-[#F5F0E6]/85 border-[#E6DDD0]'
    : 'bg-[#161619]/85 border-white/[0.06]';

  const mutedText = isLight ? 'text-[#756D63]' : 'text-[#8F8982]';

  return (
    <div
      className={`relative w-full max-w-[1220px] h-[740px] max-h-[86dvh] rounded-[24px] border shadow-[0_28px_80px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col transition-colors ${shellClass}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {notice && (
        <div
          className={`absolute top-4 right-6 z-40 px-4 py-2 rounded-full text-xs font-semibold shadow-lg border ${
            isLight
              ? 'bg-[#1D1B19] text-[#F5EFE6] border-black/10'
              : 'bg-[#F5EFE6] text-[#1D1B19] border-white/20'
          }`}
        >
          {notice}
        </div>
      )}

      {/* AREA UTAMA 3 KOLOM */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* ==================== SIDEBAR KIRI ==================== */}
        <aside
          className={`w-[220px] shrink-0 border-r flex flex-col justify-between py-6 px-4 overflow-y-auto ${sidebarClass}`}
        >
          <div className="space-y-6">
            {/* Logo Nocturne */}
            <div className="flex items-center gap-2.5 px-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isLight ? 'bg-[#7A1626] text-[#FBF9F5]' : 'bg-[#F5EFE6] text-[#141417]'
                }`}
              >
                <DiscIcon className="w-5 h-5" />
              </div>
              <span className="font-serif-display text-[26px] leading-none tracking-tight">
                nocturne
              </span>
            </div>

            {/* Jelajahi (Hanya Beranda, Cari, Mode Vinyl — tanpa Library & Queue) */}
            <div className="space-y-1">
              <p className={`px-2.5 pb-1 text-[10px] font-bold tracking-[0.14em] uppercase ${mutedText}`}>
                Jelajahi
              </p>
              <button
                type="button"
                onClick={() => {
                  setNav({ type: 'home' });
                  setSearchQuery('');
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                  nav.type === 'home'
                    ? isLight
                      ? 'bg-[#CBD8E4] text-[#1D1B19] font-semibold'
                      : 'bg-white/[0.09] text-white font-semibold'
                    : `${mutedText} hover:bg-black/5 dark:hover:bg-white/[0.05]`
                }`}
              >
                <HomeIcon className="w-4 h-4" />
                <span>Beranda</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setNav({ type: 'search' });
                  setTimeout(() => searchInputRef.current?.focus(), 60);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                  nav.type === 'search'
                    ? isLight
                      ? 'bg-[#CBD8E4] text-[#1D1B19] font-semibold'
                      : 'bg-white/[0.09] text-white font-semibold'
                    : `${mutedText} hover:bg-black/5 dark:hover:bg-white/[0.05]`
                }`}
              >
                <SearchIcon className="w-4 h-4" />
                <span>Cari</span>
              </button>

              <button
                type="button"
                onClick={onOpenVinyl}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${mutedText} ${
                  isLight ? 'hover:bg-black/5 hover:text-[#1D1B19]' : 'hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <DiscIcon className="w-4 h-4" />
                <span>Mode Vinyl</span>
              </button>
            </div>

            {/* Koleksi Kamu (Playlists) */}
            <div className={`pt-4 border-t ${isLight ? 'border-[#E5DCCB]' : 'border-white/[0.07]'}`}>
              <div className="flex items-center justify-between px-2.5 pb-2">
                <span className={`text-[10px] font-bold tracking-[0.14em] uppercase ${mutedText}`}>
                  Koleksi Kamu
                </span>
                <button
                  type="button"
                  onClick={() => setCreatingPlaylist((prev) => !prev)}
                  title="Buat Playlist Baru"
                  className={`p-1 rounded-md transition-colors ${mutedText} ${
                    isLight ? 'hover:bg-black/5 hover:text-[#1D1B19]' : 'hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              {creatingPlaylist && (
                <form onSubmit={handleCreatePlaylist} className="mb-2 px-1 space-y-1.5">
                  <input
                    type="text"
                    autoFocus
                    value={newPlName}
                    onChange={(e) => setNewPlName(e.target.value)}
                    placeholder="Nama playlist..."
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none select-text ${
                      isLight
                        ? 'bg-white border-[#D6CBB8] text-[#1D1B19]'
                        : 'bg-white/[0.07] border-white/15 text-white'
                    }`}
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="submit"
                      className="flex-1 py-1 rounded-lg bg-[#7A1626] text-white text-[11px] font-semibold"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingPlaylist(false);
                        setNewPlName('');
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] ${
                        isLight ? 'bg-[#E6DDD0]' : 'bg-white/10'
                      }`}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-0.5 max-h-[210px] overflow-y-auto pr-0.5">
                {playlists.length === 0 ? (
                  <p className={`px-2.5 py-1.5 text-[11px] ${mutedText}`}>
                    Klik + untuk buat playlist
                  </p>
                ) : (
                  playlists.map((pl) => {
                    const isActive = nav.type === 'playlist' && nav.playlistId === pl.id;
                    const isFav = pl.name.toLowerCase() === FAVORITES_NAME.toLowerCase();
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() =>
                          pl.id !== undefined && setNav({ type: 'playlist', playlistId: pl.id })
                        }
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] transition-colors text-left ${
                          isActive
                            ? isLight
                              ? 'bg-[#E5DAC8] text-[#1D1B19] font-semibold'
                              : 'bg-white/[0.09] text-white font-semibold'
                            : `${mutedText} ${
                                isLight ? 'hover:bg-black/5' : 'hover:bg-white/[0.05]'
                              }`
                        }`}
                      >
                        {isFav ? (
                          <HeartIcon className="w-3.5 h-3.5 shrink-0 text-[#7A1626]" />
                        ) : (
                          <ListMusicIcon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        )}
                        <span className="truncate flex-1">{pl.name}</span>
                        <span className="text-[10px] opacity-60">{pl.trackIds.length}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Kartu Bawah Import / Audio Lokal */}
          <div
            className={`mt-4 p-3 rounded-2xl border ${
              isLight
                ? 'bg-[#EAE3D5]/90 border-[#DFD5C3]'
                : 'bg-[#1D1D22] border-white/[0.06]'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase text-[#7A9BB8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7A9BB8]" />
              <span>Audio Lokal</span>
            </div>
            <p className={`text-[11px] mt-0.5 mb-2.5 ${mutedText}`}>
              {tracks.length} lagu siap offline
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                isLight
                  ? 'bg-[#1D1B19] text-[#FBF9F5] hover:bg-[#33302C]'
                  : 'bg-[#F5EFE6] text-[#141417] hover:bg-white'
              }`}
            >
              <UploadIcon className="w-3.5 h-3.5" />
              <span>Import MP3</span>
            </button>
          </div>
        </aside>

        {/* ==================== KOLOM TENGAH ==================== */}
        <section className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* Header Breadcrumb + Search */}
          <div className="px-7 pt-5 pb-3 flex items-center justify-between gap-4 shrink-0">
            <div className={`text-xs flex items-center gap-2 ${mutedText}`}>
              <button
                type="button"
                onClick={() => setNav({ type: 'home' })}
                className="hover:underline"
              >
                Beranda
              </button>
              <span>›</span>
              <span className={isLight ? 'text-[#1D1B19] font-medium' : 'text-[#F4EFE6] font-medium'}>
                {activePlaylist ? activePlaylist.name : nav.type === 'search' ? 'Pencarian' : 'Pilihan untukmu'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <SearchIcon
                  className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`}
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul atau artis..."
                  className={`w-48 focus:w-60 transition-all pl-8 pr-7 py-1.5 rounded-full border text-xs focus:outline-none select-text ${
                    isLight
                      ? 'bg-[#EFE9DC] border-[#DFD5C4] text-[#1D1B19] placeholder:text-[#8A8177]'
                      : 'bg-white/[0.06] border-white/10 text-white placeholder:text-[#7D7770]'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                  >
                    <CloseIcon className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={toggleSortOrder}
                className={`px-3 py-1.5 rounded-full border text-[11px] font-semibold transition-colors ${
                  isLight
                    ? 'bg-[#EFE9DC] border-[#DFD5C4] text-[#1D1B19] hover:bg-[#E5DCCB]'
                    : 'bg-white/[0.06] border-white/10 text-[#E5DFD5] hover:bg-white/[0.12]'
                }`}
              >
                {sortOrder === 'az' ? 'A–Z' : 'Z–A'}
              </button>
            </div>
          </div>

          {/* Konten Scroll Tengah */}
          <div className="flex-1 min-h-0 overflow-y-auto px-7 pb-6">
            {/* HERO CARD KREM KHAS NOCTURNE */}
            <div className="rounded-[20px] bg-[#F5EFE3] text-[#1C1A18] border border-[#E5DAC8] p-6 mb-6 flex items-center justify-between gap-6 shadow-sm">
              <div className="min-w-0 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#7A1626] mb-1.5">
                    {activePlaylist ? 'PLAYLIST KAMU' : '01 / PILIHAN MALAM'}
                  </p>
                  <h1 className="font-serif-display text-[44px] leading-[1.02] tracking-tight text-[#1A1816] truncate">
                    {activePlaylist
                      ? activePlaylist.name
                      : heroTrack
                      ? heroTrack.title
                      : 'Nocturne'}
                  </h1>
                  <p className="text-xs text-[#6B6259] mt-2 truncate">
                    {activePlaylist
                      ? `${filteredTracks.length} lagu tersimpan • Koleksi offline`
                      : heroTrack
                      ? `${heroTrack.artist} • ${heroTrack.album}`
                      : 'Impor file MP3 untuk mulai mendengarkan secara offline'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      if (filteredTracks.length > 0) {
                        playTrackList(filteredTracks);
                      } else {
                        fileInputRef.current?.click();
                      }
                    }}
                    className="px-5 py-2.5 rounded-full bg-[#7A1626] hover:bg-[#8E1C2F] text-[#FAF6EE] text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors"
                  >
                    <PlayIcon className="w-3.5 h-3.5" />
                    <span>{filteredTracks.length > 0 ? 'Putar koleksi' : 'Import MP3'}</span>
                  </button>

                  {currentTrack && (
                    <button
                      type="button"
                      onClick={handleToggleFavorite}
                      title="Simpan ke Lagu Favorit"
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                        isCurrentFavorite
                          ? 'bg-[#7A1626] text-white'
                          : 'bg-[#E5D7BF] text-[#5B4E3F] hover:bg-[#DCCAA9]'
                      }`}
                    >
                      <HeartIcon className="w-4 h-4" filled={isCurrentFavorite} />
                    </button>
                  )}

                  {activePlaylist && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditPlName(activePlaylist.name);
                        setEditingPlaylist((prev) => !prev);
                      }}
                      className="px-3.5 py-2 rounded-full border border-[#D4C5AE] hover:bg-[#EAE0CE] text-[11px] font-semibold text-[#473E35]"
                    >
                      Edit Playlist
                    </button>
                  )}
                </div>
              </div>

              {/* Cover Art Hero */}
              <div className="w-36 h-36 shrink-0 rounded-2xl overflow-hidden bg-[#2C181B] shadow-md flex items-center justify-center">
                {heroTrack?.coverUrl ? (
                  <img
                    src={heroTrack.coverUrl}
                    alt={heroTrack.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <DiscIcon className="w-12 h-12 text-[#E8D8C3]/50" />
                )}
              </div>
            </div>

            {/* Inline Edit Playlist */}
            {activePlaylist && editingPlaylist && (
              <form
                onSubmit={handleSaveRename}
                className={`mb-5 p-3 rounded-2xl border flex flex-wrap items-center gap-2 ${
                  isLight
                    ? 'bg-[#F3EEE4] border-[#E0D6C4]'
                    : 'bg-white/[0.05] border-white/10'
                }`}
              >
                <input
                  type="text"
                  value={editPlName}
                  onChange={(e) => setEditPlName(e.target.value)}
                  className={`flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border text-xs focus:outline-none select-text ${
                    isLight
                      ? 'bg-white border-[#D6CBB8]'
                      : 'bg-black/30 border-white/15 text-white'
                  }`}
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-[#7A1626] text-white text-xs font-semibold"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCurrentPlaylist}
                  className="px-3 py-1.5 rounded-lg bg-red-500/15 text-red-500 text-xs font-semibold"
                >
                  Hapus
                </button>
              </form>
            )}

            {/* Header Tabel Lagu */}
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-serif-display text-[26px] leading-none">
                {activePlaylist ? activePlaylist.name : 'Pilihan untukmu'}
              </h2>
              {filteredTracks.length > 12 && (
                <button
                  type="button"
                  onClick={() => setShowAllSongs((prev) => !prev)}
                  className={`text-xs font-medium hover:underline ${mutedText}`}
                >
                  {showAllSongs ? 'Tampilkan ringkas' : `Lihat semua (${filteredTracks.length}) ›`}
                </button>
              )}
            </div>

            {/* Kolom Header Tabel */}
            <div
              className={`grid grid-cols-[28px_1fr_140px_48px_32px] items-center gap-3 px-3 pb-2 text-[10px] font-bold tracking-[0.12em] uppercase border-b ${
                isLight
                  ? 'border-[#E6DDD0] text-[#8D8479]'
                  : 'border-white/[0.07] text-[#76706A]'
              }`}
            >
              <span>#</span>
              <span>Judul</span>
              <span className="hidden sm:block">Album</span>
              <span className="flex justify-end">
                <ClockIcon className="w-3.5 h-3.5" />
              </span>
              <span />
            </div>

            {/* Baris Lagu */}
            {filteredTracks.length === 0 ? (
              <div className={`py-12 text-center text-xs ${mutedText}`}>
                {tracks.length === 0
                  ? 'Belum ada lagu. Klik "Import MP3" di sebelah kiri.'
                  : activePlaylist
                  ? 'Playlist ini belum berisi lagu. Klik ikon ⋯ di lagu mana saja untuk menambahkannya.'
                  : `Tidak ada lagu cocok dengan "${searchQuery}".`}
              </div>
            ) : (
              <div className="divide-y divide-transparent mt-1 space-y-0.5">
                {visibleTracks.map((track, idx) => {
                  const isCurrent = track.id === currentTrack?.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => playTrack(track)}
                      className={`grid grid-cols-[28px_1fr_140px_48px_32px] items-center gap-3 px-3 py-2 rounded-xl cursor-pointer transition-colors ${
                        isCurrent
                          ? isLight
                            ? 'bg-[#EAE0CE]'
                            : 'bg-white/[0.08]'
                          : isLight
                          ? 'hover:bg-[#F1EAE0]'
                          : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <span
                        className={`text-xs tabular-nums ${
                          isCurrent ? 'text-[#7A1626] font-bold' : mutedText
                        }`}
                      >
                        {isCurrent && isPlaying
                          ? 'ılı'
                          : String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg overflow-hidden shrink-0 flex items-center justify-center ${
                            isLight ? 'bg-[#E5DAC8]' : 'bg-[#25252A]'
                          }`}
                        >
                          {track.coverUrl ? (
                            <img
                              src={track.coverUrl}
                              alt={track.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <MusicNoteIcon className="w-4 h-4 opacity-50" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold truncate ${
                              isCurrent && isLight ? 'text-[#7A1626]' : ''
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className={`text-[11px] truncate ${mutedText}`}>
                            {track.artist}
                          </p>
                        </div>
                      </div>

                      <span className={`text-xs truncate hidden sm:block ${mutedText}`}>
                        {track.album}
                      </span>

                      <span className={`text-xs tabular-nums text-right ${mutedText}`}>
                        {formatTime(track.duration)}
                      </span>

                      <TrackActionMenu
                        track={track}
                        activePlaylistId={activePlaylist?.id ?? null}
                        onNotify={showNotice}
                        variant="horizontal"
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ==================== PANEL KANAN: ANTREAN ==================== */}
        <aside
          className={`hidden xl:flex w-[265px] shrink-0 border-l flex-col p-5 overflow-y-auto ${rightPanelClass}`}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif-display text-[24px] leading-none">Antrean</h2>
            {queuedTracks.length > 0 && (
              <button
                type="button"
                onClick={clearQueue}
                className={`text-[11px] font-medium hover:underline ${mutedText}`}
              >
                Bersihkan
              </button>
            )}
          </div>

          {/* Kartu Sedang Diputar */}
          <div
            className={`rounded-2xl p-3 border mb-5 ${
              isLight
                ? 'bg-[#FBF9F5] border-[#E6DDD0]'
                : 'bg-[#1B1B20] border-white/[0.06]'
            }`}
          >
            <div
              className={`aspect-square w-full rounded-xl overflow-hidden mb-3 flex items-center justify-center ${
                isLight ? 'bg-[#E7DEC9]' : 'bg-[#26262C]'
              }`}
            >
              {currentTrack?.coverUrl ? (
                <img
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <DiscIcon className="w-12 h-12 opacity-30" />
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider uppercase text-[#7A9BB8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7A9BB8]" />
              <span>Sedang Diputar</span>
            </div>
            <p className="text-sm font-semibold truncate mt-1">
              {currentTrack ? currentTrack.title : 'Belum ada lagu'}
            </p>
            <p className={`text-xs truncate ${mutedText}`}>
              {currentTrack ? currentTrack.artist : 'Pilih lagu untuk diputar'}
            </p>
          </div>

          {/* Daftar Berikutnya */}
          <p className={`text-[10px] font-bold tracking-[0.14em] uppercase mb-2.5 ${mutedText}`}>
            {queuedTracks.length > 0 ? `Antrean Manual (${queuedTracks.length})` : 'Berikutnya'}
          </p>

          <div className="space-y-1.5 flex-1">
            {upNextList.length === 0 ? (
              <p className={`text-xs ${mutedText}`}>Belum ada lagu berikutnya.</p>
            ) : (
              upNextList.map((track, idx) => (
                <div
                  key={`${track.id}-${idx}`}
                  onClick={() => {
                    if (queuedTracks.length > 0) removeFromQueue(idx);
                    playTrack(track);
                  }}
                  className={`flex items-center gap-2.5 p-1.5 rounded-xl cursor-pointer transition-colors ${
                    isLight ? 'hover:bg-[#EAE1D2]' : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg overflow-hidden shrink-0 flex items-center justify-center ${
                      isLight ? 'bg-[#E5DAC8]' : 'bg-[#26262C]'
                    }`}
                  >
                    {track.coverUrl ? (
                      <img
                        src={track.coverUrl}
                        alt={track.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <MusicNoteIcon className="w-3.5 h-3.5 opacity-50" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">{track.title}</p>
                    <p className={`text-[11px] truncate ${mutedText}`}>{track.artist}</p>
                  </div>
                  <span className={`text-[11px] tabular-nums shrink-0 ${mutedText}`}>
                    {formatTime(track.duration)}
                  </span>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>

      {/* ==================== BOTTOM PLAYER BAR ==================== */}
      <footer
        className={`h-[76px] shrink-0 border-t px-6 flex items-center gap-6 ${
          isLight
            ? 'bg-[#F5F0E6]/95 border-[#E5DAC8]'
            : 'bg-[#151518]/95 border-white/[0.07]'
        }`}
      >
        {/* Info Lagu Kiri */}
        <div className="w-[230px] shrink-0 flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-lg overflow-hidden shrink-0 flex items-center justify-center ${
              isLight ? 'bg-[#E5DAC8]' : 'bg-[#25252B]'
            }`}
          >
            {currentTrack?.coverUrl ? (
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <MusicNoteIcon className="w-4 h-4 opacity-50" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">
              {currentTrack ? currentTrack.title : 'Nocturne'}
            </p>
            <p className={`text-[11px] truncate ${mutedText}`}>
              {currentTrack ? currentTrack.artist : 'Siap diputar'}
            </p>
          </div>
          {currentTrack && (
            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`p-1.5 rounded-full transition-colors ${
                isCurrentFavorite ? 'text-[#7A1626]' : `${mutedText} hover:opacity-100`
              }`}
            >
              <HeartIcon className="w-4 h-4" filled={isCurrentFavorite} />
            </button>
          )}
        </div>

        {/* Kontrol & Progress Tengah */}
        <div className="flex-1 flex flex-col items-center max-w-[520px] mx-auto">
          <div className="flex items-center gap-5 mb-1.5">
            <button
              type="button"
              onClick={() => {
                toggleShuffle();
                showNotice(isShuffle ? 'Acak: Nonaktif' : 'Acak: Aktif');
              }}
              title="Acak (Shuffle)"
              className={`p-1 transition-colors ${
                isShuffle
                  ? 'text-[#8E1C2F]'
                  : `${mutedText} ${isLight ? 'hover:text-[#1D1B19]' : 'hover:text-white'}`
              }`}
            >
              <ShuffleIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={prevTrack}
              aria-label="Lagu sebelumnya"
              className={`p-1 transition-colors ${
                isLight ? 'text-[#2D2A27] hover:text-black' : 'text-[#E8E2D9] hover:text-white'
              }`}
            >
              <PrevIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label="Putar atau jeda"
              className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm active:scale-95 transition-transform ${
                isLight
                  ? 'bg-[#7A1626] text-[#FBF9F5] hover:bg-[#8E1C2F]'
                  : 'bg-[#F5EFE6] text-[#141417] hover:bg-white'
              }`}
            >
              {isPlaying ? (
                <PauseIcon className="w-4 h-4" />
              ) : (
                <PlayIcon className="w-4 h-4 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="Lagu berikutnya"
              className={`p-1 transition-colors ${
                isLight ? 'text-[#2D2A27] hover:text-black' : 'text-[#E8E2D9] hover:text-white'
              }`}
            >
              <NextIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                const nextMsg =
                  repeatMode === 'off'
                    ? 'Ulangi: Semua Lagu'
                    : repeatMode === 'all'
                    ? 'Ulangi: 1 Lagu'
                    : 'Ulangi: Nonaktif';
                cycleRepeat();
                showNotice(nextMsg);
              }}
              title="Ulangi (Repeat)"
              className={`p-1 transition-colors ${
                repeatMode !== 'off'
                  ? 'text-[#8E1C2F]'
                  : `${mutedText} ${isLight ? 'hover:text-[#1D1B19]' : 'hover:text-white'}`
              }`}
            >
              {repeatMode === 'one' ? (
                <RepeatOneIcon className="w-4 h-4" />
              ) : (
                <RepeatIcon className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="w-full flex items-center gap-2.5">
            <span className={`text-[10px] tabular-nums w-8 text-right ${mutedText}`}>
              {formatTime(currentTime)}
            </span>
            <div
              onClick={(e) => {
                if (duration <= 0) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seek(ratio * duration);
              }}
              className={`flex-1 h-1 rounded-full cursor-pointer overflow-hidden ${
                isLight ? 'bg-[#DDD3C2]' : 'bg-white/15'
              }`}
            >
              <div
                style={{ width: `${progressPercent}%` }}
                className={`h-full rounded-full transition-[width] duration-100 ${
                  isLight ? 'bg-[#7A1626]' : 'bg-[#F5EFE6]'
                }`}
              />
            </div>
            <span className={`text-[10px] tabular-nums w-8 ${mutedText}`}>
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Volume Kanan */}
        <div className="hidden md:flex items-center justify-end gap-2.5 w-[180px] shrink-0">
          <button
            type="button"
            onClick={() => setVolume(volume > 0 ? 0 : 0.8)}
            aria-label="Mute atau Unmute"
            className={mutedText}
          >
            {volume === 0 ? (
              <VolumeMuteIcon className="w-4 h-4" />
            ) : (
              <VolumeIcon className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className={`w-24 cursor-pointer ${
              isLight ? 'accent-[#7A1626]' : 'accent-[#F5EFE6]'
            }`}
          />
        </div>
      </footer>
    </div>
  );
}