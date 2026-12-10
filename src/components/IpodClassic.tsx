'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { usePlayer, type TrackItem } from '@/context/PlayerContext';
import { importAudioFiles } from '@/lib/importTracks';
import { ClickWheel } from './ClickWheel';

interface IpodClassicProps {
  onSwitchTheme?: (mode: 'modern' | 'vinyl') => void;
}

type Screen =
  | { type: 'home' }
  | { type: 'songs'; title: string; filterArtist?: string; filterAlbum?: string }
  | { type: 'artists' }
  | { type: 'albums' }
  | { type: 'volume' }
  | { type: 'delete-song' }
  | { type: 'now-playing' }
  | { type: 'settings' };

function formatTime(sec: number): string {
  if (!sec || Number.isNaN(sec) || !Number.isFinite(sec)) return '0:00';
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function IpodClassic({ onSwitchTheme }: IpodClassicProps) {
  const {
    tracks,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isShuffle,
    repeatMode,
    sortOrder,
    isLoadingLibrary,
    volume,
    setVolume,
    toggleSortOrder,
    refreshTracks,
    playTrack,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    toggleShuffle,
    cycleRepeat,
    deleteTrack,
  } = usePlayer();

  const [history, setHistory] = useState<Screen[]>([{ type: 'home' }]);
  const [indexHistory, setIndexHistory] = useState<number[]>([0]);
  const [clickSound, setClickSound] = useState(true);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  const currentScreen = history[history.length - 1];
  const selectedIndex = indexHistory[indexHistory.length - 1] ?? 0;

  const artists = useMemo(() => {
    const set = new Set(tracks.map((t) => t.artist || 'Unknown Artist'));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tracks]);

  const albums = useMemo(() => {
    const set = new Set(tracks.map((t) => t.album || 'Unknown Album'));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [tracks]);

  const deletableTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = !currentTrack?.id
      ? tracks
      : [
          ...tracks.filter((t) => t.id === currentTrack.id),
          ...tracks.filter((t) => t.id !== currentTrack.id),
        ];
    if (!q) return base;
    return base.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q)
    );
  }, [tracks, currentTrack, searchQuery]);

  const displayedSongs = useMemo(() => {
    if (currentScreen.type !== 'songs') return tracks;
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      if (currentScreen.filterArtist && t.artist !== currentScreen.filterArtist) {
        return false;
      }
      if (currentScreen.filterAlbum && t.album !== currentScreen.filterAlbum) {
        return false;
      }
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tracks, currentScreen, searchQuery]);

  const homeMenu = useMemo(
    () => [
      { id: 'songs', label: 'Songs' },
      { id: 'now-playing', label: 'Now Playing' },
      { id: 'artists', label: 'Artists' },
      { id: 'albums', label: 'Albums' },
      { id: 'import', label: 'Import MP3' },
      { id: 'shuffle', label: 'Shuffle Songs' },
      { id: 'volume', label: 'Volume' },
      { id: 'delete-song', label: 'Delete Song' },
      { id: 'theme-modern', label: 'Modern UI' },
      { id: 'theme-vinyl', label: 'Vinyl UI' },
      { id: 'settings', label: 'Settings' },
    ],
    []
  );

  const settingsMenu = useMemo(
    () => [
      { id: 'click', label: `Click Sound: ${clickSound ? 'On' : 'Off'}` },
      { id: 'shuffle', label: `Shuffle: ${isShuffle ? 'On' : 'Off'}` },
      { id: 'repeat', label: `Repeat: ${repeatMode.toUpperCase()}` },
    ],
    [clickSound, isShuffle, repeatMode]
  );

  const listLength = useMemo(() => {
    switch (currentScreen.type) {
      case 'home':
        return homeMenu.length;
      case 'songs':
        return displayedSongs.length;
      case 'artists':
        return artists.length;
      case 'albums':
        return albums.length;
      case 'delete-song':
        return deletableTracks.length;
      case 'settings':
        return settingsMenu.length;
      default:
        return 0;
    }
  }, [
    currentScreen.type,
    homeMenu.length,
    displayedSongs.length,
    artists.length,
    albums.length,
    deletableTracks.length,
    settingsMenu.length,
  ]);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, currentScreen]);

  const setCurrentIndex = (nextIdx: number) => {
    setIndexHistory((prev) => {
      const copy = [...prev];
      copy[copy.length - 1] = nextIdx;
      return copy;
    });
  };

  const pushScreen = (screen: Screen) => {
    setSearchQuery('');
    setHistory((prev) => [...prev, screen]);
    setIndexHistory((prev) => [...prev, 0]);
  };

  const handleMenuBack = () => {
    setSearchQuery('');
    if (history.length > 1) {
      setHistory((prev) => prev.slice(0, -1));
      setIndexHistory((prev) => prev.slice(0, -1));
    }
  };

  const handleScroll = (direction: 1 | -1) => {
    if (currentScreen.type === 'now-playing') {
      if (duration > 0) {
        const nextTime = Math.max(0, Math.min(duration, currentTime + direction * 5));
        seek(nextTime);
      }
      return;
    }

    if (currentScreen.type === 'volume') {
      const nextVol = Math.round((volume + direction * 0.05) * 100) / 100;
      setVolume(nextVol);
      return;
    }

    if (listLength === 0) return;
    const nextIdx = Math.max(0, Math.min(listLength - 1, selectedIndex + direction));
    setCurrentIndex(nextIdx);
  };

  const triggerFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setImportStatus(`Mengimpor ${files.length} file...`);
    try {
      const count = await importAudioFiles(files);
      await refreshTracks();
      setImportStatus(`Berhasil menambah ${count} lagu!`);
      setTimeout(() => setImportStatus(null), 2500);
    } catch (err) {
      console.error(err);
      setImportStatus('Gagal mengimpor sebagian file.');
      setTimeout(() => setImportStatus(null), 3000);
    } finally {
      e.target.value = '';
    }
  };

  const handleDeleteTrack = async (track: TrackItem) => {
    if (!track.id || deletingId !== null) return;
    if (!window.confirm(`Hapus lagu "${track.title}"?`)) return;

    setDeletingId(track.id);
    setImportStatus('Menghapus lagu...');
    try {
      await deleteTrack(track.id);
      setCurrentIndex(0);
      setImportStatus('Lagu berhasil dihapus.');
      setTimeout(() => setImportStatus(null), 2000);
    } catch (err) {
      console.error(err);
      setImportStatus('Gagal menghapus lagu.');
      setTimeout(() => setImportStatus(null), 2500);
    } finally {
      setDeletingId(null);
    }
  };

  const handlePlaySong = (track: TrackItem) => {
    playTrack(track);
    pushScreen({ type: 'now-playing' });
  };

  const executeSelection = (idx: number) => {
    if (currentScreen.type === 'home') {
      const item = homeMenu[idx];
      if (!item) return;

      switch (item.id) {
        case 'songs':
          pushScreen({ type: 'songs', title: 'Songs' });
          break;
        case 'artists':
          pushScreen({ type: 'artists' });
          break;
        case 'albums':
          pushScreen({ type: 'albums' });
          break;
        case 'import':
          triggerFilePicker();
          break;
        case 'shuffle':
          if (tracks.length > 0) {
            if (!isShuffle) toggleShuffle();
            const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
            handlePlaySong(randomTrack);
          } else {
            triggerFilePicker();
          }
          break;
        case 'volume':
          pushScreen({ type: 'volume' });
          break;
        case 'delete-song':
          pushScreen({ type: 'delete-song' });
          break;
        case 'theme-modern':
          onSwitchTheme?.('modern');
          break;
        case 'theme-vinyl':
          onSwitchTheme?.('vinyl');
          break;
        case 'now-playing':
          pushScreen({ type: 'now-playing' });
          break;
        case 'settings':
          pushScreen({ type: 'settings' });
          break;
      }
      return;
    }

    if (currentScreen.type === 'songs') {
      const track = displayedSongs[idx];
      if (track) handlePlaySong(track);
      return;
    }

    if (currentScreen.type === 'artists') {
      const artist = artists[idx];
      if (artist) {
        pushScreen({ type: 'songs', title: artist, filterArtist: artist });
      }
      return;
    }

    if (currentScreen.type === 'albums') {
      const album = albums[idx];
      if (album) {
        pushScreen({ type: 'songs', title: album, filterAlbum: album });
      }
      return;
    }

    if (currentScreen.type === 'delete-song') {
      const track = deletableTracks[idx];
      if (track) void handleDeleteTrack(track);
      return;
    }

    if (currentScreen.type === 'settings') {
      const item = settingsMenu[idx];
      if (!item) return;

      if (item.id === 'click') setClickSound((prev) => !prev);
      if (item.id === 'shuffle') toggleShuffle();
      if (item.id === 'repeat') cycleRepeat();
      return;
    }

    if (currentScreen.type === 'volume') {
      setVolume(volume > 0 ? 0 : 0.8);
      return;
    }

    if (currentScreen.type === 'now-playing') {
      togglePlay();
    }
  };

  const screenTitle = useMemo(() => {
    switch (currentScreen.type) {
      case 'home':
        return 'iPod';
      case 'songs':
        return currentScreen.title;
      case 'artists':
        return 'Artists';
      case 'albums':
        return 'Albums';
      case 'volume':
        return 'Volume';
      case 'delete-song':
        return 'Delete Song';
      case 'now-playing':
        return 'Now Playing';
      case 'settings':
        return 'Settings';
    }
  }, [currentScreen]);

  const showcaseCover = useMemo(() => {
    if (currentTrack?.coverUrl) return currentTrack.coverUrl;
    return tracks.find((t) => t.coverUrl)?.coverUrl;
  }, [currentTrack, tracks]);

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const currentTrackIndex = currentTrack
    ? tracks.findIndex((t) => t.id === currentTrack.id) + 1
    : 0;

  return (
    <div className="relative flex flex-col items-center justify-between w-[332px] max-w-[94vw] h-[575px] max-h-[84dvh] rounded-[36px] p-5 bg-gradient-to-b from-[#eaebed] via-[#d7d9dc] to-[#bfc2c7] shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_2px_3px_rgba(255,255,255,0.9),inset_0_-3px_8px_rgba(0,0,0,0.2)] border border-white/60">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* LAYAR LCD IPOD CLASSIC */}
      <div className="w-full h-[238px] rounded-[10px] bg-white border-[3px] border-[#252629] shadow-[inset_0_2px_8px_rgba(0,0,0,0.35),0_1px_0_rgba(255,255,255,0.7)] overflow-hidden flex flex-col text-neutral-900 font-sans">
        {/* Status Bar Atas */}
        <div className="h-6 px-2 flex items-center justify-between bg-gradient-to-b from-[#fcfcfc] via-[#e6e7e9] to-[#cfd1d5] border-b border-neutral-400/70 shrink-0">
          <span className="text-[11px] font-bold truncate max-w-[140px] text-neutral-800">
            {screenTitle}
          </span>
          <div className="flex items-center gap-1.5">
            {/* Tombol Pintas Balik ke Tampilan Musik (Now Playing) */}
            {currentTrack && currentScreen.type !== 'now-playing' && (
              <button
                type="button"
                onClick={() => pushScreen({ type: 'now-playing' })}
                title="Kembali ke Now Playing"
                className="px-1.5 py-[1px] rounded bg-[#1d6ae5] text-white text-[9px] font-bold hover:brightness-110"
              >
                {isPlaying ? '▶ Music' : '❚❚ Music'}
              </button>
            )}
            {currentTrack && currentScreen.type === 'now-playing' && (
              <span className="text-[10px] font-bold text-[#1d6ae5]">
                {isPlaying ? '▶' : '❚❚'}
              </span>
            )}
            <div className="flex items-center">
              <div className="w-5 h-2.5 border border-neutral-600 rounded-[2px] p-[1px] bg-white">
                <div className="w-full h-full bg-gradient-to-b from-[#9be564] to-[#4caf2b]" />
              </div>
              <div className="w-[2px] h-1.5 bg-neutral-600 rounded-r-[1px]" />
            </div>
          </div>
        </div>

        {importStatus && (
          <div className="bg-[#1d6ae5] text-white text-[10px] font-semibold px-2 py-1 text-center shrink-0">
            {importStatus}
          </div>
        )}

        <div className="flex-1 min-h-0 flex overflow-hidden bg-white">
          {/* 1. LAYAR HOME */}
          {currentScreen.type === 'home' && (
            <>
              <div className="w-1/2 h-full overflow-y-auto border-r border-neutral-300/80 py-0.5">
                {homeMenu.map((item, idx) => {
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      ref={isActive ? activeItemRef : null}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        executeSelection(idx);
                      }}
                      className={`w-full px-2.5 py-[5px] flex items-center justify-between text-left text-[12px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-gradient-to-b from-[#5aa9fa] to-[#1d6ae5] text-white'
                          : 'text-neutral-900 hover:bg-neutral-100'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      {isActive && <span className="text-[10px] ml-1">›</span>}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => currentTrack && pushScreen({ type: 'now-playing' })}
                className="w-1/2 h-full relative bg-gradient-to-br from-neutral-800 via-neutral-900 to-black flex items-center justify-center overflow-hidden text-left"
              >
                {showcaseCover ? (
                  <>
                    <img
                      src={showcaseCover}
                      alt="Album Art"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 text-white">
                      <p className="text-[10px] font-bold truncate">
                        {currentTrack?.title ?? `${tracks.length} Lagu`}
                      </p>
                      <p className="text-[9px] text-neutral-300 truncate">
                        {currentTrack?.artist ?? 'Siap diputar offline'}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center p-3 text-center text-neutral-300">
                    <span className="text-3xl mb-1.5">♫</span>
                    <p className="text-[11px] font-semibold text-white">
                      {isLoadingLibrary
                        ? 'Memuat...'
                        : tracks.length > 0
                        ? `${tracks.length} Lagu`
                        : 'Library Kosong'}
                    </p>
                    <p className="text-[9px] text-neutral-400 mt-0.5">
                      Pilih Import MP3
                    </p>
                  </div>
                )}
              </button>
            </>
          )}

          {/* 2. LAYAR DAFTAR LAGU + SEARCH */}
          {currentScreen.type === 'songs' && (
            <div className="w-full h-full flex flex-col overflow-hidden">
              {tracks.length > 0 && (
                <div className="px-2 py-1 flex items-center gap-1.5 bg-neutral-100 border-b border-neutral-200 shrink-0">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentIndex(0);
                    }}
                    placeholder="Cari lagu / artis..."
                    className="flex-1 min-w-0 px-2 py-[2px] rounded bg-white border border-neutral-300 text-[10px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#1d6ae5] select-text"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCurrentIndex(0);
                      }}
                      className="text-[10px] font-bold text-neutral-500 px-1"
                    >
                      ✕
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      toggleSortOrder();
                      setCurrentIndex(0);
                    }}
                    className="px-1.5 py-[2px] rounded bg-white border border-neutral-300 text-[10px] font-bold text-[#1d6ae5] shrink-0"
                  >
                    {sortOrder === 'az' ? 'A–Z' : 'Z–A'}
                  </button>
                </div>
              )}

              <div className="flex-1 min-h-0 overflow-y-auto py-0.5">
                {displayedSongs.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center p-4 text-center">
                    <p className="text-xs font-semibold text-neutral-600 mb-2">
                      {tracks.length === 0
                        ? 'Belum ada lagu tersimpan'
                        : 'Lagu tidak ditemukan'}
                    </p>
                    {tracks.length === 0 && (
                      <button
                        type="button"
                        onClick={triggerFilePicker}
                        className="px-3 py-1.5 rounded bg-gradient-to-b from-[#5aa9fa] to-[#1d6ae5] text-white text-[11px] font-semibold shadow"
                      >
                        + Import MP3 dari Files
                      </button>
                    )}
                  </div>
                ) : (
                  displayedSongs.map((track, idx) => {
                    const isActive = idx === selectedIndex;
                    const isCurrent = track.id === currentTrack?.id;
                    return (
                      <button
                        key={track.id}
                        ref={isActive ? activeItemRef : null}
                        type="button"
                        onClick={() => {
                          setCurrentIndex(idx);
                          handlePlaySong(track);
                        }}
                        className={`w-full px-2.5 py-1.5 flex items-center justify-between text-left border-b border-neutral-100 ${
                          isActive
                            ? 'bg-gradient-to-b from-[#5aa9fa] to-[#1d6ae5] text-white'
                            : 'text-neutral-900'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-[12px] font-semibold truncate">
                            {isCurrent ? '♪ ' : ''}
                            {track.title}
                          </p>
                          <p
                            className={`text-[10px] truncate ${
                              isActive ? 'text-blue-100' : 'text-neutral-500'
                            }`}
                          >
                            {track.artist}
                          </p>
                        </div>
                        {isActive && <span className="text-xs shrink-0">›</span>}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 3. LAYAR ARTISTS / ALBUMS */}
          {(currentScreen.type === 'artists' || currentScreen.type === 'albums') && (
            <div className="w-full h-full overflow-y-auto py-0.5">
              {(currentScreen.type === 'artists' ? artists : albums).length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-neutral-500">
                  Belum ada data. Import MP3 dulu.
                </div>
              ) : (
                (currentScreen.type === 'artists' ? artists : albums).map((name, idx) => {
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      key={name}
                      ref={isActive ? activeItemRef : null}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        executeSelection(idx);
                      }}
                      className={`w-full px-2.5 py-1.5 flex items-center justify-between text-left text-[12px] font-semibold border-b border-neutral-100 ${
                        isActive
                          ? 'bg-gradient-to-b from-[#5aa9fa] to-[#1d6ae5] text-white'
                          : 'text-neutral-900'
                      }`}
                    >
                      <span className="truncate">{name}</span>
                      {isActive && <span className="text-xs ml-2">›</span>}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* 4. LAYAR HAPUS LAGU + SEARCH */}
          {currentScreen.type === 'delete-song' && (
            <div className="w-full h-full flex flex-col overflow-hidden">
              {tracks.length > 0 && (
                <div className="px-2 py-1 flex items-center gap-1.5 bg-neutral-100 border-b border-neutral-200 shrink-0">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentIndex(0);
                    }}
                    placeholder="Cari lagu untuk dihapus..."
                    className="flex-1 min-w-0 px-2 py-[2px] rounded bg-white border border-neutral-300 text-[10px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-red-500 select-text"
                  />
                </div>
              )}
              <div className="flex-1 min-h-0 overflow-y-auto py-0.5">
                {deletableTracks.length === 0 ? (
                  <div className="h-full flex items-center justify-center p-4 text-center text-xs text-neutral-500">
                    Tidak ada lagu untuk dihapus.
                  </div>
                ) : (
                  deletableTracks.map((track, idx) => {
                    const isActive = idx === selectedIndex;
                    const isCurrent = track.id === currentTrack?.id;
                    return (
                      <button
                        key={track.id}
                        ref={isActive ? activeItemRef : null}
                        type="button"
                        disabled={deletingId !== null}
                        onClick={() => {
                          setCurrentIndex(idx);
                          void handleDeleteTrack(track);
                        }}
                        className={`w-full px-2.5 py-1.5 flex items-center justify-between text-left border-b border-neutral-100 disabled:opacity-60 ${
                          isActive
                            ? 'bg-gradient-to-b from-[#f87171] to-[#dc2626] text-white'
                            : 'text-neutral-900'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-[12px] font-semibold truncate">
                            {isCurrent ? '♪ ' : ''}
                            {track.title}
                          </p>
                          <p
                            className={`text-[10px] truncate ${
                              isActive ? 'text-red-100' : 'text-neutral-500'
                            }`}
                          >
                            {isCurrent ? 'Sedang aktif • ' : ''}
                            {track.artist}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold shrink-0 ${
                            isActive ? 'text-white' : 'text-red-600'
                          }`}
                        >
                          {deletingId === track.id ? '...' : 'Hapus'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* 5. LAYAR SETTINGS */}
          {currentScreen.type === 'settings' && (
            <div className="w-full h-full overflow-y-auto py-0.5">
              {settingsMenu.map((item, idx) => {
                const isActive = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    ref={isActive ? activeItemRef : null}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      executeSelection(idx);
                    }}
                    className={`w-full px-2.5 py-2 flex items-center justify-between text-left text-[12px] font-semibold border-b border-neutral-100 ${
                      isActive
                        ? 'bg-gradient-to-b from-[#5aa9fa] to-[#1d6ae5] text-white'
                        : 'text-neutral-900'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 6. LAYAR VOLUME */}
          {currentScreen.type === 'volume' && (
            <div className="w-full h-full flex flex-col items-center justify-between p-4 bg-gradient-to-b from-white to-[#eef1f5]">
              <div className="text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Output Volume
                </p>
                <p className="text-3xl font-bold text-neutral-900 mt-1">
                  {Math.round(volume * 100)}%
                </p>
              </div>

              <div className="w-full space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-500">🔈</span>
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.max(
                        0,
                        Math.min(1, (e.clientX - rect.left) / rect.width)
                      );
                      setVolume(ratio);
                    }}
                    className="flex-1 h-4 rounded-full bg-neutral-300/90 shadow-[inset_0_1px_3px_rgba(0,0,0,0.35)] overflow-hidden cursor-pointer"
                  >
                    <div
                      style={{ width: `${Math.round(volume * 100)}%` }}
                      className="h-full bg-gradient-to-b from-[#6ab8ff] via-[#2b7ef7] to-[#1559c7] transition-[width] duration-100"
                    />
                  </div>
                  <span className="text-xs text-neutral-500">🔊</span>
                </div>

                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVolume(Math.round((volume - 0.1) * 100) / 100)}
                    className="px-3 py-1 rounded bg-neutral-200 hover:bg-neutral-300 text-neutral-800 text-xs font-bold border border-neutral-300"
                  >
                    − 10%
                  </button>
                  <button
                    type="button"
                    onClick={() => setVolume(volume > 0 ? 0 : 0.8)}
                    className="px-3 py-1 rounded bg-neutral-200 hover:bg-neutral-300 text-neutral-800 text-[11px] font-semibold border border-neutral-300"
                  >
                    {volume === 0 ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVolume(Math.round((volume + 0.1) * 100) / 100)}
                    className="px-3 py-1 rounded bg-neutral-200 hover:bg-neutral-300 text-neutral-800 text-xs font-bold border border-neutral-300"
                  >
                    + 10%
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-neutral-500 text-center">
                Putar Click Wheel untuk atur • Klik tengah untuk Mute
              </p>
            </div>
          )}

          {/* 7. LAYAR NOW PLAYING */}
          {currentScreen.type === 'now-playing' && (
            <div className="w-full h-full flex flex-col justify-between p-3 bg-gradient-to-b from-white to-[#eef1f5]">
              {!currentTrack ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <span className="text-2xl text-neutral-400 mb-1">♫</span>
                  <p className="text-xs font-semibold text-neutral-600">
                    Tidak ada lagu yang diputar
                  </p>
                  <button
                    type="button"
                    onClick={() => pushScreen({ type: 'songs', title: 'Songs' })}
                    className="mt-2 px-3 py-1 rounded bg-[#1d6ae5] text-white text-[11px] font-semibold"
                  >
                    Pilih Lagu
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-[10px] font-semibold text-neutral-500">
                    <span>
                      {currentTrackIndex} of {tracks.length}
                    </span>
                    <div className="flex items-center gap-2">
                      {isShuffle && <span className="text-[#1d6ae5]">SHF</span>}
                      {repeatMode !== 'off' && (
                        <span className="text-[#1d6ae5]">
                          RPT {repeatMode === 'one' ? '1' : 'ALL'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 my-auto">
                    <div className="w-24 h-24 shrink-0 rounded-[4px] bg-neutral-200 border border-neutral-300 shadow-md overflow-hidden flex items-center justify-center">
                      {currentTrack.coverUrl ? (
                        <img
                          src={currentTrack.coverUrl}
                          alt={currentTrack.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-3xl text-neutral-400">♫</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-neutral-900 leading-tight line-clamp-2">
                        {currentTrack.title}
                      </p>
                      <p className="text-[11px] font-semibold text-neutral-600 truncate mt-1">
                        {currentTrack.artist}
                      </p>
                      <p className="text-[10px] text-neutral-500 truncate mt-0.5">
                        {currentTrack.album}
                      </p>
                    </div>
                  </div>

                  <div className="w-full pt-1">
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
                      className="w-full h-2.5 rounded-full bg-neutral-300/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)] overflow-hidden cursor-pointer"
                    >
                      <div
                        style={{ width: `${progressPercent}%` }}
                        className="h-full bg-gradient-to-b from-[#6ab8ff] via-[#2b7ef7] to-[#1559c7] transition-[width] duration-150"
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-semibold text-neutral-600 mt-1">
                      <span>{formatTime(currentTime)}</span>
                      <span>-{formatTime(Math.max(0, duration - currentTime))}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CLICK WHEEL */}
      <div className="flex-1 flex items-center justify-center w-full pt-3">
        <ClickWheel
          onScroll={handleScroll}
          onSelect={() => executeSelection(selectedIndex)}
          onMenu={handleMenuBack}
          onPlayPause={togglePlay}
          onNext={nextTrack}
          onPrev={prevTrack}
          clickSoundEnabled={clickSound}
        />
      </div>
    </div>
  );
}