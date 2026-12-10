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
import { db, type Track } from '@/lib/db';

export interface TrackItem extends Track {
  coverUrl?: string;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type SortOrder = 'recent' | 'az';

interface PlayerContextType {
  tracks: TrackItem[];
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
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (time: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  deleteTrack: (id: number) => Promise<void>;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [rawTracks, setRawTracks] = useState<TrackItem[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('recent');
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true);
  const [volume, setVolumeState] = useState(1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioUrlRef = useRef<string | null>(null);
  const coverUrlsRef = useRef<string[]>([]);

  const tracks = useMemo(() => {
    if (sortOrder === 'az') {
      return [...rawTracks].sort((a, b) =>
        a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
      );
    }
    return rawTracks;
  }, [rawTracks, sortOrder]);

  const currentTrack = tracks.find((t) => t.id === currentTrackId) ?? null;

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleSortOrder = useCallback(() => {
    setSortOrder((prev) => (prev === 'recent' ? 'az' : 'recent'));
  }, []);

  const refreshTracks = useCallback(async () => {
    setIsLoadingLibrary(true);
    try {
      const savedTracks = await db.tracks.orderBy('addedAt').reverse().toArray();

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
    if (!audio || !track.id) return;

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
  }, [tracks, currentTrack, currentTrackId, isShuffle, repeatMode, playTrack]);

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