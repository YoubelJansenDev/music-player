'use client';

import React, { useState } from 'react';
import { usePlayer, type TrackItem } from '@/context/PlayerContext';
import { useTheme } from '@/context/ThemeContext';
import {
  CloseIcon,
  ListMusicIcon,
  MoreHorizontalIcon,
  MoreVerticalIcon,
  MusicNoteIcon,
  NextIcon,
  PlusIcon,
  QueueIcon,
  TrashIcon,
} from './Icons';

interface TrackActionMenuProps {
  track: TrackItem;
  activePlaylistId?: number | null;
  onNotify?: (message: string) => void;
  variant?: 'horizontal' | 'vertical';
}

export function TrackActionMenu({
  track,
  activePlaylistId = null,
  onNotify,
  variant = 'horizontal',
}: TrackActionMenuProps) {
  const {
    playlists,
    playNext,
    addToQueue,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    createPlaylist,
    deleteTrack,
  } = usePlayer();
  const { colorMode } = useTheme();
  const isLight = colorMode === 'light';

  const [open, setOpen] = useState(false);
  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const closeAll = () => {
    setOpen(false);
    setShowPlaylistPicker(false);
    setNewPlaylistName('');
  };

  const handlePlayNext = () => {
    playNext(track);
    onNotify?.(`"${track.title}" akan diputar berikutnya.`);
    closeAll();
  };

  const handleAddQueue = () => {
    addToQueue(track);
    onNotify?.(`"${track.title}" ditambahkan ke antrean.`);
    closeAll();
  };

  const handleAddToPlaylist = async (playlistId: number, playlistName: string) => {
    if (track.id === undefined) return;
    await addTrackToPlaylist(playlistId, track.id);
    onNotify?.(`Ditambahkan ke "${playlistName}".`);
    closeAll();
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim() || track.id === undefined) return;
    const name = newPlaylistName.trim();
    await createPlaylist(name, track.id);
    onNotify?.(`Playlist "${name}" dibuat & lagu ditambahkan.`);
    closeAll();
  };

  const handleRemoveFromPlaylist = async () => {
    if (activePlaylistId == null || track.id === undefined) return;
    await removeTrackFromPlaylist(activePlaylistId, track.id);
    onNotify?.(`"${track.title}" dikeluarkan dari playlist.`);
    closeAll();
  };

  const handleDelete = async () => {
    if (track.id === undefined) return;
    if (!window.confirm(`Hapus permanen "${track.title}" dari koleksi?`)) return;
    await deleteTrack(track.id);
    onNotify?.(`"${track.title}" dihapus.`);
    closeAll();
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label="Opsi lagu"
        title="Opsi lagu"
        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors shrink-0 ${
          isLight
            ? 'text-[#7A7167] hover:text-[#1A1816] hover:bg-black/5'
            : 'text-[#8F8982] hover:text-[#F5EFE6] hover:bg-white/10'
        }`}
      >
        {variant === 'horizontal' ? (
          <MoreHorizontalIcon className="w-4 h-4" />
        ) : (
          <MoreVerticalIcon className="w-4 h-4" />
        )}
      </button>

      {open && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            closeAll();
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[320px] rounded-2xl border shadow-2xl overflow-hidden ${
              isLight
                ? 'bg-[#FAF6EE] border-[#E4DACB] text-[#1A1816]'
                : 'bg-[#19191D] border-white/10 text-[#F5EFE6]'
            }`}
          >
            <div
              className={`p-3.5 border-b flex items-center gap-3 ${
                isLight ? 'border-[#E6DDD0]' : 'border-white/10'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-lg overflow-hidden shrink-0 flex items-center justify-center ${
                  isLight ? 'bg-[#EAE2D3]' : 'bg-[#26262C]'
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
                <p className="text-xs font-semibold truncate">{track.title}</p>
                <p
                  className={`text-[11px] truncate ${
                    isLight ? 'text-[#6F675E]' : 'text-[#9B958E]'
                  }`}
                >
                  {track.artist}
                </p>
              </div>
              <button
                type="button"
                onClick={closeAll}
                className="p-1.5 rounded-full hover:bg-black/10 opacity-70 hover:opacity-100"
              >
                <CloseIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            {!showPlaylistPicker ? (
              <div className="p-1.5 space-y-0.5 text-xs">
                <button
                  type="button"
                  onClick={handlePlayNext}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition-colors \${
                    isLight ? 'hover:bg-[#EFE7DA]' : 'hover:bg-white/[0.07]'
                  }`}
                >
                  <NextIcon className="w-4 h-4 text-[#8C1D2E]" />
                  <div>
                    <p className="font-semibold">Putar Berikutnya</p>
                    <p className="text-[10px] opacity-60">Langsung setelah lagu ini</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleAddQueue}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition-colors \${
                    isLight ? 'hover:bg-[#EFE7DA]' : 'hover:bg-white/[0.07]'
                  }`}
                >
                  <QueueIcon className="w-4 h-4 text-[#8C1D2E]" />
                  <div>
                    <p className="font-semibold">Tambah ke Antrean</p>
                    <p className="text-[10px] opacity-60">Masukkan ke daftar tunggu</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPlaylistPicker(true)}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left transition-colors ${
                    isLight ? 'hover:bg-[#EFE7DA]' : 'hover:bg-white/[0.07]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ListMusicIcon className="w-4 h-4 text-[#8C1D2E]" />
                    <div>
                      <p className="font-semibold">Tambah ke Playlist</p>
                      <p className="text-[10px] opacity-60">Simpan ke koleksimu</p>
                    </div>
                  </div>
                  <span className="opacity-50">›</span>
                </button>

                {activePlaylistId !== null && (
                  <button
                    type="button"
                    onClick={handleRemoveFromPlaylist}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-amber-500/15 flex items-center gap-3 text-left text-amber-500 transition-colors"
                  >
                    <CloseIcon className="w-4 h-4" />
                    <span className="font-semibold">Keluarkan dari Playlist</span>
                  </button>
                )}

                <div
                  className={`my-1 border-t ${
                    isLight ? 'border-[#E6DDD0]' : 'border-white/10'
                  }`}
                />

                <button
                  type="button"
                  onClick={handleDelete}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-red-500/15 flex items-center gap-3 text-left text-red-500 transition-colors"
                >
                  <TrashIcon className="w-4 h-4" />
                  <span className="font-semibold">Hapus Lagu</span>
                </button>
              </div>
            ) : (
              <div className="p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowPlaylistPicker(false)}
                    className="text-xs opacity-70 hover:opacity-100"
                  >
                    ← Kembali
                  </button>
                  <span className="text-xs font-bold">Pilih Playlist</span>
                  <span className="w-10" />
                </div>

                <div className="max-h-40 overflow-y-auto space-y-1">
                  {playlists.length === 0 ? (
                    <p className="text-[11px] opacity-60 text-center py-3">
                      Belum ada playlist. Buat baru di bawah.
                    </p>
                  ) : (
                    playlists.map((pl) => {
                      const alreadyIn =
                        track.id !== undefined && pl.trackIds.includes(track.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() =>
                            pl.id !== undefined && handleAddToPlaylist(pl.id, pl.name)
                          }
                          className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-left text-xs transition-colors ${
                            isLight
                              ? 'bg-[#EFE7DA] hover:bg-[#E5DAC8]'
                              : 'bg-white/[0.06] hover:bg-white/[0.12]'
                          }`}
                        >
                          <span className="font-semibold truncate">{pl.name}</span>
                          <span className="text-[10px] opacity-60 ml-2 shrink-0">
                            {alreadyIn ? 'Tersimpan' : `${pl.trackIds.length} lagu`}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleCreateAndAdd} className="flex gap-1.5 pt-1">
                  <input
                    type="text"
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="Nama playlist baru..."
                    className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none select-text \${
                      isLight
                        ? 'bg-white border-[#D9CEBC] text-[#1A1816]'
                        : 'bg-white/[0.07] border-white/15 text-white'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={!newPlaylistName.trim()}
                    className="px-3 py-1.5 rounded-lg bg-[#7A1626] hover:bg-[#8E1C2F] disabled:opacity-40 text-xs font-semibold text-white flex items-center gap-1"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}