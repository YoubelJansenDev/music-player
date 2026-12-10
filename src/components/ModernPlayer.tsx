'use client';

import React, { useMemo, useRef, useState } from 'react';
import { usePlayer, type TrackItem } from '@/context/PlayerContext';
import { useTheme } from '@/context/ThemeContext';
import { importAudioFiles } from '@/lib/importTracks';
import { TrackActionMenu } from './TrackActionMenu';
import {
  ArrowLeftIcon,
  ChevronDownIcon,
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
  QueueIcon,
  RepeatIcon,
  RepeatOneIcon,
  SearchIcon,
  ShuffleIcon,
  UploadIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from './Icons';

export type VisualMode = 'mobile' | 'vinyl';

interface ModernPlayerProps {
  mode: VisualMode;
  onChangeMode: (mode: 'desktop' | 'mobile' | 'vinyl' | 'ipod') => void;
}

const FAVORITES_NAME = 'Lagu Favorit';

function formatTime(sec: number): string {
  if (!sec || Number.isNaN(sec) || !Number.isFinite(sec)) return '0:00';
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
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
    addTrackToPlaylist,
    removeTrackFromPlaylist,
  } = usePlayer();

  const { colorMode, mobileBg } = useTheme();
  const isLight = colorMode === 'light';
  const hasCustomBg = mobileBg.type !== 'default';

  const [tab, setTab] = useState<'player' | 'search' | 'library'>('player');
  const [listFilter, setListFilter] = useState<'all' | 'queue' | number>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showVolume, setShowVolume] = useState(false);
  const [vinylSide, setVinylSide] = useState<'A' | 'B'>('A');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2200);
  };

  const trackMap = useMemo(() => {
    const map = new Map<number, TrackItem>();
    tracks.forEach((t) => {
      if (t.id !== undefined) map.set(t.id, t);
    });
    return map;
  }, [tracks]);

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

  const activePlaylist = useMemo(() => {
    if (typeof listFilter !== 'number') return null;
    return playlists.find((p) => p.id === listFilter) ?? null;
  }, [listFilter, playlists]);

  const baseList = useMemo(() => {
    if (tab === 'search') return tracks;
    if (listFilter === 'queue') return queuedTracks;
    if (activePlaylist) {
      return activePlaylist.trackIds
        .map((id) => trackMap.get(id))
        .filter((t): t is TrackItem => Boolean(t));
    }
    return tracks;
  }, [tab, listFilter, queuedTracks, activePlaylist, trackMap, tracks]);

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

  const currentTrackIndex = currentTrack
    ? tracks.findIndex((t) => t.id === currentTrack.id) + 1
    : 0;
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

  const cardSurface = isLight
    ? hasCustomBg
      ? 'bg-[#FBF9F5]/84 backdrop-blur-xl border-[#E5DAC8] text-[#1D1B19]'
      : 'bg-[#FBF9F5] border-[#E6DDD0] text-[#1D1B19]'
    : hasCustomBg
    ? 'bg-[#121215]/82 backdrop-blur-xl border-white/12 text-[#F5EFE6]'
    : 'bg-[#121215] border-white/[0.08] text-[#F5EFE6]';

  const mutedText = isLight ? 'text-[#776E64]' : 'text-[#8F8982]';
  const pillSurface = isLight
    ? 'bg-[#EFE9DC] text-[#1D1B19] hover:bg-[#E5DAC8]'
    : 'bg-white/[0.07] text-[#EAE4DB] hover:bg-white/[0.12]';

  return (
    <div
      className={`relative w-full max-w-[390px] h-[720px] max-h-[84dvh] rounded-[34px] border shadow-[0_24px_70px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col transition-colors ${cardSurface}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {statusNotice && (
        <div
          className={`absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full text-[11px] font-semibold shadow-lg whitespace-nowrap ${
            isLight ? 'bg-[#1D1B19] text-[#FBF9F5]' : 'bg-[#F5EFE6] text-[#141417]'
          }`}
        >
          {statusNotice}
        </div>
      )}

      {/* ==================== TAMPILAN MODE VINYL (PAS UKURAN HP) ==================== */}
      {mode === 'vinyl' && tab === 'player' ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between px-5 pt-4 pb-4 overflow-y-auto">
          {/* Header Vinyl */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onChangeMode('mobile')}
              aria-label="Kembali ke Mobile"
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${pillSurface}`}
            >
              <ArrowLeftIcon className="w-4 h-4" />
            </button>

            <div className="text-center">
              <p className={`text-[9px] font-bold tracking-[0.18em] uppercase ${mutedText}`}>
                NOCTURNE / 33⅓ RPM
              </p>
              <h1 className="font-serif-display text-[22px] leading-tight">Mode Vinyl</h1>
            </div>

            {currentTrack ? (
              <TrackActionMenu
                track={currentTrack}
                onNotify={showNotice}
                variant="horizontal"
              />
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-9 h-9 rounded-full flex items-center justify-center ${pillSurface}`}
              >
                <PlusIcon className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Plinth Vinyl — ukuran responsif pas di layar HP */}
          <div
            className={`relative my-2.5 w-full aspect-[1/0.92] rounded-[22px] border p-3.5 flex items-center justify-center overflow-hidden ${
              isLight
                ? 'bg-[#D7C09E] border-[#C7AD87] text-[#3E3225]'
                : 'bg-[#461820] border-[#61232E] text-[#E6C7BA]'
            }`}
          >
            {/* Micro-labels 4 sudut seperti mockup Nocturne Vinyl */}
            <span className="absolute top-3 left-3.5 text-[9px] font-bold tracking-[0.14em] uppercase opacity-75">
              SIDE {vinylSide}
            </span>
            <span className="absolute top-3 right-3.5 text-[9px] font-bold tracking-[0.14em] uppercase opacity-75">
              33⅓ RPM
            </span>
            <span className="absolute bottom-3 left-3.5 text-[9px] font-bold tracking-[0.12em] uppercase opacity-80 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isPlaying ? 'bg-amber-300 animate-pulse' : 'bg-current opacity-50'
                }`}
              />
              {isPlaying ? 'SEDANG DIPUTAR' : 'JEDA'}
            </span>
            <span className="absolute bottom-3 right-3.5 text-[9px] font-bold tracking-[0.14em] uppercase opacity-75">
              STEREO / {String(Math.max(1, currentTrackIndex)).padStart(2, '0')}
            </span>

            {/* Piringan Hitam Responsif */}
            <div className="relative flex items-center justify-center -ml-5">
              <div
                style={{
                  background:
                    'repeating-radial-gradient(circle at center, #151518 0px, #151518 2px, #242429 3px, #101013 4px)',
                  animationPlayState: isPlaying ? 'running' : 'paused',
                }}
                className="relative w-[min(56vw,210px)] h-[min(56vw,210px)] rounded-full border-[3px] border-[#0C0C0E] shadow-[0_14px_34px_rgba(0,0,0,0.55)] flex items-center justify-center animate-vinyl-spin"
              >
                <div className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_45deg,transparent_0deg,rgba(255,255,255,0.1)_40deg,transparent_85deg,transparent_180deg,rgba(255,255,255,0.08)_220deg,transparent_270deg)]" />

                {/* Label Tengah Krem */}
                <div className="relative w-[42%] h-[42%] rounded-full bg-[#F5EFE3] border-2 border-[#D9CCB7] text-[#1D1B19] flex flex-col items-center justify-center p-2 text-center shadow-inner overflow-hidden">
                  {currentTrack?.coverUrl && (
                    <img
                      src={currentTrack.coverUrl}
                      alt={currentTrack.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-20"
                    />
                  )}
                  <span className="relative text-[6px] font-bold tracking-[0.16em] uppercase text-[#7A1626]">
                    NOCTURNE
                  </span>
                  <span className="relative font-serif-display text-[11px] leading-tight line-clamp-1 max-w-[90%]">
                    {currentTrack ? currentTrack.title : 'Afterglow'}
                  </span>
                  <div className="relative w-2.5 h-2.5 my-0.5 rounded-full bg-[#151518] border border-[#8E8375]" />
                  <span className="relative text-[6px] uppercase tracking-wider text-[#5B5248] truncate max-w-[85%]">
                    {currentTrack ? currentTrack.artist : 'SIDE A'}
                  </span>
                </div>
              </div>

              {/* Tonearm Metalik */}
              <div
                className={`pointer-events-none absolute -top-2 -right-8 origin-top transition-transform duration-500 ease-out ${
                  isPlaying ? 'rotate-[22deg]' : 'rotate-[4deg]'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-[#1C1C20] border-2 border-[#D6CCC0]/60 shadow-md flex items-center justify-center">
                  <div className="w-3.5 h-3.5 rounded-full bg-[#E8DFD1]" />
                </div>
                <div className="w-1.5 h-24 bg-gradient-to-b from-[#E5DDD0] to-[#9E968B] rounded-full mx-auto -mt-1.5 shadow" />
                <div className="w-3 h-5 bg-[#1B1B1F] border border-[#D6CCC0]/50 rounded-sm mx-auto -mt-1 -ml-1 rotate-[18deg] shadow-md" />
              </div>
            </div>
          </div>

          {/* Pill SIDE A / SIDE B + 12 INCH / LP */}
          <div className="flex items-center justify-between my-1">
            <div className="flex items-center gap-1.5">
              {(['A', 'B'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => {
                    setVinylSide(side);
                    if (tracks.length > 1) nextTrack();
                  }}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider transition-colors ${
                    vinylSide === side
                      ? isLight
                        ? 'bg-[#7A1626] text-[#FBF9F5]'
                        : 'bg-[#F5EFE6] text-[#141417]'
                      : pillSurface
                  }`}
                >
                  SIDE {side}
                </button>
              ))}
            </div>
            <span className={`text-[10px] font-semibold tracking-wider uppercase ${mutedText}`}>
              12 INCH / LP
            </span>
          </div>

          {/* Info Lagu + Heart */}
          <div className="flex items-center justify-between gap-3 mt-1.5">
            <div className="min-w-0">
              <h2 className="font-serif-display text-[28px] leading-tight truncate">
                {currentTrack ? currentTrack.title : 'Belum Ada Lagu'}
              </h2>
              <p className={`text-xs truncate ${mutedText}`}>
                {currentTrack
                  ? `${currentTrack.artist} / ${currentTrack.album}`
                  : 'Pilih lagu di tab Koleksi'}
              </p>
            </div>
            {currentTrack && (
              <button
                type="button"
                onClick={handleToggleFavorite}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  isCurrentFavorite ? 'bg-[#7A1626] text-white' : pillSurface
                }`}
              >
                <HeartIcon className="w-4 h-4" filled={isCurrentFavorite} />
              </button>
            )}
          </div>

          {/* Progress Bar */}
          <div className="mt-2.5">
            <div
              onClick={(e) => {
                if (duration <= 0) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seek(ratio * duration);
              }}
              className={`h-1 w-full rounded-full cursor-pointer overflow-hidden ${
                isLight ? 'bg-[#DFD5C4]' : 'bg-white/15'
              }`}
            >
              <div
                style={{ width: `${progressPercent}%` }}
                className={`h-full rounded-full ${isLight ? 'bg-[#7A1626]' : 'bg-[#F5EFE6]'}`}
              />
            </div>
            <div className={`flex justify-between text-[10px] tabular-nums mt-1.5 ${mutedText}`}>
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Kontrol SVG */}
          <div className="my-2 flex items-center justify-between px-3">
            <button
              type="button"
              onClick={toggleShuffle}
              className={`p-2 ${isShuffle ? 'text-[#8E1C2F]' : mutedText}`}
            >
              <ShuffleIcon className="w-4 h-4" />
            </button>
            <button type="button" onClick={prevTrack} className="p-2">
              <PrevIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className={`w-13 h-13 rounded-full flex items-center justify-center shadow-md active:scale-95 transition-transform ${
                isLight ? 'bg-[#7A1626] text-[#FBF9F5]' : 'bg-[#F5EFE6] text-[#141417]'
              }`}
            >
              {isPlaying ? (
                <PauseIcon className="w-5 h-5" />
              ) : (
                <PlayIcon className="w-5 h-5 ml-0.5" />
              )}
            </button>
            <button type="button" onClick={nextTrack} className="p-2">
              <NextIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              className={`p-2 ${repeatMode !== 'off' ? 'text-[#8E1C2F]' : mutedText}`}
            >
              {repeatMode === 'one' ? (
                <RepeatOneIcon className="w-4 h-4" />
              ) : (
                <RepeatIcon className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Footer Vinyl */}
          <div className={`flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider pt-1 ${mutedText}`}>
            <span>
              TREK {String(Math.max(0, currentTrackIndex)).padStart(2, '0')} DARI{' '}
              {String(tracks.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => {
                setListFilter('queue');
                setTab('library');
              }}
              className="flex items-center gap-1.5 hover:opacity-100"
            >
              <QueueIcon className="w-3.5 h-3.5" />
              <span>Antrean</span>
            </button>
          </div>
        </div>
      ) : (
        /* ==================== TAMPILAN NOCTURNE MOBILE ==================== */
        <>
          {tab === 'player' && (
            <div className="flex-1 min-h-0 flex flex-col justify-between px-5 pt-4 pb-3 overflow-y-auto">
              {/* Header Mobile */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setListFilter('all');
                    setTab('library');
                  }}
                  aria-label="Buka Daftar Lagu"
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${pillSurface}`}
                >
                  <ChevronDownIcon className="w-4 h-4" />
                </button>

                <div className="text-center">
                  <p className={`text-[9px] font-bold tracking-[0.18em] uppercase ${mutedText}`}>
                    SEDANG DIPUTAR
                  </p>
                  <p className="text-xs font-semibold truncate max-w-[180px]">
                    {activePlaylist ? activePlaylist.name : 'Pilihan untukmu'}
                  </p>
                </div>

                {currentTrack ? (
                  <TrackActionMenu
                    track={currentTrack}
                    onNotify={showNotice}
                    variant="horizontal"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-9 h-9 rounded-full flex items-center justify-center ${pillSurface}`}
                  >
                    <PlusIcon className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Cover Art Kotak Rounded Khas Nocturne */}
              <div className="my-3 flex items-center justify-center">
                <div
                  className={`w-[min(74vw,268px)] aspect-square rounded-[22px] overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.35)] flex items-center justify-center ${
                    isLight ? 'bg-[#E5DAC8]' : 'bg-[#1D1D22]'
                  }`}
                >
                  {currentTrack?.coverUrl ? (
                    <img
                      src={currentTrack.coverUrl}
                      alt={currentTrack.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 opacity-50">
                      <DiscIcon className="w-14 h-14" />
                      <span className="font-serif-display text-lg">nocturne</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Judul Serif + Artis + Favorit */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="font-serif-display text-[30px] leading-tight truncate">
                    {currentTrack ? currentTrack.title : 'Belum Ada Lagu'}
                  </h1>
                  <p className={`text-xs truncate mt-0.5 ${mutedText}`}>
                    {currentTrack ? currentTrack.artist : 'Klik Koleksi untuk impor MP3'}
                  </p>
                </div>

                {currentTrack && (
                  <button
                    type="button"
                    onClick={handleToggleFavorite}
                    aria-label="Favorit"
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isCurrentFavorite ? 'bg-[#7A1626] text-white' : pillSurface
                    }`}
                  >
                    <HeartIcon className="w-4 h-4" filled={isCurrentFavorite} />
                  </button>
                )}
              </div>

              {/* Progress Bar */}
              <div className="mt-3">
                <div
                  onClick={(e) => {
                    if (duration <= 0) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    seek(ratio * duration);
                  }}
                  className={`h-1 w-full rounded-full cursor-pointer overflow-hidden ${
                    isLight ? 'bg-[#DFD5C4]' : 'bg-white/15'
                  }`}
                >
                  <div
                    style={{ width: `${progressPercent}%` }}
                    className={`h-full rounded-full ${isLight ? 'bg-[#7A1626]' : 'bg-[#F5EFE6]'}`}
                  />
                </div>
                <div className={`flex justify-between text-[10px] tabular-nums mt-1.5 ${mutedText}`}>
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Kontrol Pemutaran SVG */}
              <div className="my-2.5 flex items-center justify-between px-3">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label="Acak"
                  className={`p-2 transition-colors ${isShuffle ? 'text-[#8E1C2F]' : mutedText}`}
                >
                  <ShuffleIcon className="w-4 h-4" />
                </button>
                <button type="button" onClick={prevTrack} aria-label="Sebelumnya" className="p-2">
                  <PrevIcon className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Putar atau Jeda"
                  className={`w-14 h-14 rounded-full flex items-center justify-center shadow-md active:scale-95 transition-transform ${
                    isLight ? 'bg-[#7A1626] text-[#FBF9F5]' : 'bg-[#F5EFE6] text-[#141417]'
                  }`}
                >
                  {isPlaying ? (
                    <PauseIcon className="w-5 h-5" />
                  ) : (
                    <PlayIcon className="w-5 h-5 ml-0.5" />
                  )}
                </button>
                <button type="button" onClick={nextTrack} aria-label="Berikutnya" className="p-2">
                  <NextIcon className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-label="Ulangi"
                  className={`p-2 transition-colors ${
                    repeatMode !== 'off' ? 'text-[#8E1C2F]' : mutedText
                  }`}
                >
                  {repeatMode === 'one' ? (
                    <RepeatOneIcon className="w-4 h-4" />
                  ) : (
                    <RepeatIcon className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Bar Perangkat Ini (Volume) & Antrean */}
              <div className="space-y-2">
                {showVolume && (
                  <div
                    className={`px-3.5 py-2 rounded-xl flex items-center gap-3 ${
                      isLight ? 'bg-[#EFE9DC]' : 'bg-white/[0.07]'
                    }`}
                  >
                    <span className={`text-[10px] w-7 tabular-nums ${mutedText}`}>
                      {Math.round(volume * 100)}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className={`flex-1 cursor-pointer ${
                        isLight ? 'accent-[#7A1626]' : 'accent-[#F5EFE6]'
                      }`}
                    />
                  </div>
                )}

                <div
                  className={`px-3.5 py-2.5 rounded-2xl flex items-center justify-between text-xs font-medium ${
                    isLight ? 'bg-[#EFE9DC]' : 'bg-white/[0.06]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setShowVolume((prev) => !prev)}
                    className="flex items-center gap-2"
                  >
                    {volume === 0 ? (
                      <VolumeMuteIcon className="w-4 h-4 opacity-75" />
                    ) : (
                      <VolumeIcon className="w-4 h-4 opacity-75" />
                    )}
                    <span>Perangkat ini</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setListFilter('queue');
                      setTab('library');
                    }}
                    className="flex items-center gap-1.5 opacity-85 hover:opacity-100"
                  >
                    <QueueIcon className="w-4 h-4" />
                    <span>Antrean{queuedTracks.length > 0 ? ` (${queuedTracks.length})` : ''}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB CARI & KOLEKSI ==================== */}
          {(tab === 'search' || tab === 'library') && (
            <div className="flex-1 min-h-0 flex flex-col px-5 pt-4 pb-2">
              <div className="flex items-center justify-between mb-3 shrink-0">
                <h2 className="font-serif-display text-[26px] leading-none">
                  {tab === 'search'
                    ? 'Cari Lagu'
                    : listFilter === 'queue'
                    ? 'Antrean'
                    : activePlaylist
                    ? activePlaylist.name
                    : 'Koleksi'}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Import MP3"
                    className={`h-8 px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1 ${pillSurface}`}
                  >
                    <UploadIcon className="w-3.5 h-3.5" />
                    <span>Import</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleSortOrder}
                    className={`h-8 px-2.5 rounded-full text-[11px] font-semibold ${pillSurface}`}
                  >
                    {sortOrder === 'az' ? 'A–Z' : 'Z–A'}
                  </button>
                </div>
              </div>

              {/* Filter Chips pada Tab Koleksi */}
              {tab === 'library' && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 shrink-0 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setListFilter('all')}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      listFilter === 'all'
                        ? 'bg-[#7A1626] text-white'
                        : pillSurface
                    }`}
                  >
                    Semua ({tracks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setListFilter('queue')}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      listFilter === 'queue'
                        ? 'bg-[#7A1626] text-white'
                        : pillSurface
                    }`}
                  >
                    Antrean ({queuedTracks.length})
                  </button>
                  {playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => pl.id !== undefined && setListFilter(pl.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                        listFilter === pl.id
                          ? 'bg-[#7A1626] text-white'
                          : pillSurface
                      }`}
                    >
                      {pl.name} ({pl.trackIds.length})
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleQuickNewPlaylist}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 flex items-center gap-1 border ${
                      isLight ? 'border-[#D5C9B6]' : 'border-white/15'
                    }`}
                  >
                    <PlusIcon className="w-3 h-3" />
                    <span>Playlist</span>
                  </button>
                </div>
              )}

              {/* Search Bar */}
              <div className="relative mb-3 shrink-0">
                <SearchIcon
                  className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${mutedText}`}
                />
                <input
                  type="text"
                  autoFocus={tab === 'search'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul, artis, atau album..."
                  className={`w-full pl-9 pr-8 py-2 rounded-xl border text-xs focus:outline-none select-text ${
                    isLight
                      ? 'bg-[#F3EEE4] border-[#E0D6C4] text-[#1D1B19]'
                      : 'bg-white/[0.06] border-white/10 text-white'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${mutedText}`}
                  >
                    <CloseIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Aksi cepat playlist / antrean */}
              {tab === 'library' && activePlaylist && filteredTracks.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTrackList(filteredTracks);
                    setTab('player');
                  }}
                  className="mb-2.5 w-full py-2 rounded-xl bg-[#7A1626] text-white text-xs font-semibold flex items-center justify-center gap-2 shrink-0"
                >
                  <PlayIcon className="w-3.5 h-3.5" />
                  <span>Putar Semua di {activePlaylist.name}</span>
                </button>
              )}

              {tab === 'library' && listFilter === 'queue' && queuedTracks.length > 0 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className={`mb-2 text-[11px] font-semibold self-end ${mutedText}`}
                >
                  Bersihkan Antrean
                </button>
              )}

              {/* Daftar Lagu */}
              <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
                {filteredTracks.length === 0 ? (
                  <div className={`h-full flex flex-col items-center justify-center text-center text-xs gap-2 ${mutedText}`}>
                    <p>
                      {tracks.length === 0
                        ? 'Belum ada lagu tersimpan.'
                        : 'Tidak ada lagu untuk ditampilkan.'}
                    </p>
                  </div>
                ) : (
                  filteredTracks.map((track, idx) => {
                    const isCurrent = track.id === currentTrack?.id;
                    return (
                      <div
                        key={`${track.id}-${idx}`}
                        onClick={() => {
                          if (tab === 'library' && listFilter === 'queue') {
                            removeFromQueue(idx);
                          }
                          playTrack(track);
                          setTab('player');
                        }}
                        className={`flex items-center gap-3 p-2 rounded-xl cursor-pointer transition-colors ${
                          isCurrent
                            ? isLight
                              ? 'bg-[#EAE0CE]'
                              : 'bg-white/[0.09]'
                            : isLight
                            ? 'hover:bg-[#F1EAE0]'
                            : 'hover:bg-white/[0.05]'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-lg overflow-hidden shrink-0 flex items-center justify-center ${
                            isLight ? 'bg-[#E5DAC8]' : 'bg-[#25252B]'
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
                        <div className="min-w-0 flex-1">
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
                        {tab === 'library' && listFilter === 'queue' ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromQueue(idx);
                            }}
                            className={`p-1.5 ${mutedText}`}
                          >
                            <CloseIcon className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <TrackActionMenu
                            track={track}
                            activePlaylistId={activePlaylist?.id ?? null}
                            onNotify={showNotice}
                            variant="vertical"
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* BOTTOM NAVIGATION BAR KHAS NOCTURNE MOBILE */}
          <nav
            className={`shrink-0 border-t px-3 py-2 grid grid-cols-4 gap-1 ${
              isLight
                ? 'bg-[#F5F0E6]/95 border-[#E5DAC8]'
                : 'bg-[#151519]/95 border-white/[0.07]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                onChangeMode('mobile');
                setTab('player');
              }}
              className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors ${
                tab === 'player' && mode === 'mobile'
                  ? isLight
                    ? 'bg-[#CBD8E4] text-[#1D1B19]'
                    : 'bg-white/[0.1] text-white'
                  : mutedText
              }`}
            >
              <HomeIcon className="w-4 h-4" />
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('search')}
              className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors ${
                tab === 'search'
                  ? isLight
                    ? 'bg-[#CBD8E4] text-[#1D1B19]'
                    : 'bg-white/[0.1] text-white'
                  : mutedText
              }`}
            >
              <SearchIcon className="w-4 h-4" />
              <span>Cari</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('library')}
              className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors ${
                tab === 'library'
                  ? isLight
                    ? 'bg-[#CBD8E4] text-[#1D1B19]'
                    : 'bg-white/[0.1] text-white'
                  : mutedText
              }`}
            >
              <ListMusicIcon className="w-4 h-4" />
              <span>Koleksi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab('player');
                onChangeMode('vinyl');
              }}
              className={`py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold transition-colors ${mutedText}`}
            >
              <DiscIcon className="w-4 h-4" />
              <span>Vinyl</span>
            </button>
          </nav>
        </>
      )}
    </div>
  );
}