'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from 'react';
import { db, type Track, type Playlist } from '@/lib/db';

export interface TrackItem extends Track {
  coverUrl?: string;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type SortOrder = 'az' | 'za';

interface PlayerContextType {
  tracks: TrackItem[];
  playlists: Playlist[];
  queuedTracks: TrackItem[];
  currentTrack: TrackItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  sortOrder: SortOrder;
  isLoadingLibrary: boolean;
  volume: number;
  setVolume: (vol: number) => void;
  toggleSortOrder: () => void;
  refreshTracks: () => Promise<void>;
  playTrack: (track: TrackItem) => void;
  playTrackList: (list: TrackItem[]) => void;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (time: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  deleteTrack: (id: number) => Promise<void>;
  // Queue
  playNext: (track: TrackItem) => void;
  addToQueue: (track: TrackItem) => void;
  removeFromQueue: (queueIndex: number) => void;
  clearQueue: () => void;
  // Playlists
  createPlaylist: (name: string, initialTrackId?: number) => Promise<number | undefined>;
  renamePlaylist: (playlistId: number, newName: string) => Promise<void>;
  deletePlaylist: (playlistId: number) => Promise<void>;
  addTrackToPlaylist: (playlistId: number, trackId: number) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: number, trackId: number) => Promise<void>;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [rawTracks, setRawTracks] = useState<TrackItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [queueIds, setQueueIds] = useState<number[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('az');
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true);
  const [volume, setVolumeState] = useState(1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioUrlRef = useRef<string | null>(null);
  const coverUrlsRef = useRef<string[]>([]);

  const tracks = useMemo(() => {
    const sorted = [...rawTracks].sort((a, b) =>
      a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
    );
    return sortOrder === 'za' ? sorted.reverse() : sorted;
  }, [rawTracks, sortOrder]);

  const trackMap = useMemo(() => {
    const map = new Map<number, TrackItem>();
    tracks.forEach((t) => {
      if (t.id !== undefined) map.set(t.id, t);
    });
    return map;
  }, [tracks]);

  const queuedTracks = useMemo(() => {
    return queueIds
      .map((id) => trackMap.get(id))
      .filter((t): t is TrackItem => Boolean(t));
  }, [queueIds, trackMap]);

  const currentTrack = currentTrackId !== null ? trackMap.get(currentTrackId) ?? null : null;

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleSortOrder = useCallback(() => {
    setSortOrder((prev) => (prev === 'az' ? 'za' : 'az'));
  }, []);

  const refreshPlaylists = useCallback(async () => {
    const savedPlaylists = await db.playlists.orderBy('createdAt').toArray();
    setPlaylists(savedPlaylists);
  }, []);

  const refreshTracks = useCallback(async () => {
    setIsLoadingLibrary(true);
    try {
      const [savedTracks, savedPlaylists] = await Promise.all([
        db.tracks.orderBy('addedAt').reverse().toArray(),
        db.playlists.orderBy('createdAt').toArray(),
      ]);

      coverUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      coverUrlsRef.current = [];

      const tracksWithCovers: TrackItem[] = savedTracks.map((track) => {
        let coverUrl: string | undefined;
        if (track.coverBlob) {
          coverUrl = URL.createObjectURL(track.coverBlob);
          coverUrlsRef.current.push(coverUrl);
        }
        return { ...track, coverUrl };
      });

      setRawTracks(tracksWithCovers);
      setPlaylists(savedPlaylists);
    } finally {
      setIsLoadingLibrary(false);
    }
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = 1;
    audioRef.current = audio;

    refreshTracks();

    return () => {
      audio.pause();
      if (activeAudioUrlRef.current) {
        URL.revokeObjectURL(activeAudioUrlRef.current);
      }
      coverUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [refreshTracks]);

  const playTrack = useCallback((track: TrackItem) => {
    const audio = audioRef.current;
    if (!audio || track.id === undefined) return;

    if (activeAudioUrlRef.current) {
      URL.revokeObjectURL(activeAudioUrlRef.current);
    }

    const audioUrl = URL.createObjectURL(track.audioBlob);
    activeAudioUrlRef.current = audioUrl;

    audio.src = audioUrl;
    audio.load();
    setCurrentTrackId(track.id);
    setCurrentTime(0);
    setDuration(track.duration || 0);

    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch((err) => {
        console.warn('Gagal memutar audio:', err);
        setIsPlaying(false);
      });

    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album,
        artwork: track.coverUrl
          ? [{ src: track.coverUrl, sizes: '512x512', type: 'image/jpeg' }]
          : [],
      });
    }
  }, []);

  const playTrackList = useCallback(
    (list: TrackItem[]) => {
      if (list.length === 0) return;
      playTrack(list[0]);
      const restIds = list
        .slice(1)
        .map((t) => t.id)
        .filter((id): id is number => id !== undefined);
      setQueueIds(restIds);
    },
    [playTrack]
  );

  const playNext = useCallback((track: TrackItem) => {
    if (track.id === undefined) return;
    const id = track.id;
    setQueueIds((prev) => [id, ...prev]);
  }, []);

  const addToQueue = useCallback((track: TrackItem) => {
    if (track.id === undefined) return;
    const id = track.id;
    setQueueIds((prev) => [...prev, id]);
  }, []);

  const removeFromQueue = useCallback((queueIndex: number) => {
    setQueueIds((prev) => prev.filter((_, idx) => idx !== queueIndex));
  }, []);

  const clearQueue = useCallback(() => {
    setQueueIds([]);
  }, []);

  const createPlaylist = useCallback(
    async (name: string, initialTrackId?: number) => {
      const trimmed = name.trim();
      if (!trimmed) return undefined;
      const newId = await db.playlists.add({
        name: trimmed,
        trackIds: initialTrackId !== undefined ? [initialTrackId] : [],
        createdAt: Date.now(),
      });
      await refreshPlaylists();
      return newId;
    },
    [refreshPlaylists]
  );

  const renamePlaylist = useCallback(
    async (playlistId: number, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      await db.playlists.update(playlistId, { name: trimmed });
      await refreshPlaylists();
    },
    [refreshPlaylists]
  );

  const deletePlaylist = useCallback(
    async (playlistId: number) => {
      await db.playlists.delete(playlistId);
      await refreshPlaylists();
    },
    [refreshPlaylists]
  );

  const addTrackToPlaylist = useCallback(
    async (playlistId: number, trackId: number) => {
      const pl = await db.playlists.get(playlistId);
      if (!pl) return;
      if (!pl.trackIds.includes(trackId)) {
        await db.playlists.update(playlistId, {
          trackIds: [...pl.trackIds, trackId],
        });
        await refreshPlaylists();
      }
    },
    [refreshPlaylists]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: number, trackId: number) => {
      const pl = await db.playlists.get(playlistId);
      if (!pl) return;
      await db.playlists.update(playlistId, {
        trackIds: pl.trackIds.filter((id) => id !== trackId),
      });
      await refreshPlaylists();
    },
    [refreshPlaylists]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack && tracks.length > 0) {
      playTrack(tracks[0]);
      return;
    }

    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.warn('Gagal resume audio:', err));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [currentTrack, tracks, playTrack]);

  const nextTrack = useCallback(() => {
    if (tracks.length === 0) return;

    if (repeatMode === 'one' && currentTrack) {
      playTrack(currentTrack);
      return;
    }

    // Prioritaskan antrian (Play Next / Add to Queue) lebih dulu
    if (queueIds.length > 0) {
      const validIdx = queueIds.findIndex((id) => trackMap.has(id));
      if (validIdx !== -1) {
        const nextQueuedTrack = trackMap.get(queueIds[validIdx])!;
        setQueueIds((prev) => prev.slice(validIdx + 1));
        playTrack(nextQueuedTrack);
        return;
      } else {
        setQueueIds([]);
      }
    }

    if (isShuffle && tracks.length > 1) {
      const candidates = tracks.filter((t) => t.id !== currentTrackId);
      const randomTrack = candidates[Math.floor(Math.random() * candidates.length)];
      playTrack(randomTrack);
      return;
    }

    const currentIndex = tracks.findIndex((t) => t.id === currentTrackId);
    const isLast = currentIndex === tracks.length - 1;

    if (isLast && repeatMode === 'off') {
      setIsPlaying(false);
      return;
    }

    const nextIndex = (currentIndex + 1) % tracks.length;
    playTrack(tracks[nextIndex]);
  }, [
    tracks,
    trackMap,
    queueIds,
    currentTrack,
    currentTrackId,
    isShuffle,
    repeatMode,
    playTrack,
  ]);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (tracks.length === 0 || !audio) return;

    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const currentIndex = tracks.findIndex((t) => t.id === currentTrackId);
    const prevIndex = currentIndex <= 0 ? tracks.length - 1 : currentIndex - 1;
    playTrack(tracks[prevIndex]);
  }, [tracks, currentTrackId, playTrack]);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio || Number.isNaN(time)) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  const toggleShuffle = useCallback(() => {
    setIsShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) =>
      prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'
    );
  }, []);

  const deleteTrack = useCallback(
    async (id: number) => {
      if (id === currentTrackId && audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        setIsPlaying(false);
        setCurrentTrackId(null);
        setCurrentTime(0);
        setDuration(0);
      }

      setQueueIds((prev) => prev.filter((qId) => qId !== id));

      // Bersihkan ID lagu yang dihapus dari semua playlist
      const allPl = await db.playlists.toArray();
      await Promise.all(
        allPl
          .filter((pl) => pl.id !== undefined && pl.trackIds.includes(id))
          .map((pl) =>
            db.playlists.update(pl.id!, {
              trackIds: pl.trackIds.filter((tId) => tId !== id),
            })
          )
      );

      await db.tracks.delete(id);
      await refreshTracks();
    },
    [currentTrackId, refreshTracks]
  );

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => {
      if (audio.duration && !Number.isNaN(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => nextTrack();

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', togglePlay);
        navigator.mediaSession.setActionHandler('pause', togglePlay);
        navigator.mediaSession.setActionHandler('nexttrack', nextTrack);
        navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
      } catch {
        // Abaikan jika browser tidak mendukung salah satu action
      }
    }

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [nextTrack, prevTrack, togglePlay]);

  return (
    <PlayerContext.Provider
      value={{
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
        isLoadingLibrary,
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
        deleteTrack,
        playNext,
        addToQueue,
        removeFromQueue,
        clearQueue,
        createPlaylist,
        renamePlaylist,
        deletePlaylist,
        addTrackToPlaylist,
        removeTrackFromPlaylist,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error('usePlayer harus dipakai di dalam PlayerProvider');
  }
  return ctx;
}