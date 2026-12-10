'use client';

import React, { useState } from 'react';
import { usePlayer, type TrackItem } from '@/context/PlayerContext';

interface TrackActionMenuProps {
  track: TrackItem;
  activePlaylistId?: number | null;
  onNotify?: (message: string) => void;
}

export function TrackActionMenu({
  track,
  activePlaylistId = null,
  onNotify,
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
    onNotify?.(`"${track.title}" ditambahkan ke antrian.`);
    closeAll();
  };

  const handleAddToPlaylist = async (playlistId: number, playlistName: string) => {
    if (track.id === undefined) return;
    await addTrackToPlaylist(playlistId, track.id);
    onNotify?.(`Ditambahkan ke playlist "${playlistName}".`);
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
    if (!window.confirm(`Hapus permanen "${track.title}" dari library?`)) return;
    await deleteTrack(track.id);
    onNotify?.(`"${track.title}" dihapus dari library.`);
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
        className="w-7 h-7 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white flex items-center justify-center text-sm font-bold transition-colors shrink-0"
      >
        ⋮
      </button>

      {open && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            closeAll();
          }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[310px] rounded-2xl bg-[#181822] border border-white/15 shadow-2xl overflow-hidden text-white"
          >
            {/* Header Lagu */}
            <div className="p-3.5 border-b border-white/10 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-neutral-800 shrink-0 flex items-center justify-center">
                {track.coverUrl ? (
                  <img
                    src={track.coverUrl}
                    alt={track.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-neutral-500">♫</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{track.title}</p>
                <p className="text-[11px] text-neutral-400 truncate">{track.artist}</p>
              </div>
              <button
                type="button"
                onClick={closeAll}
                className="text-xs text-neutral-400 hover:text-white px-1.5 py-1"
              >
                ✕
              </button>
            </div>

            {!showPlaylistPicker ? (
              <div className="p-1.5 space-y-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={handlePlayNext}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-white/[0.08] flex items-center gap-3 text-left transition-colors"
                >
                  <span className="text-sm text-rose-400">⏭</span>
                  <div>
                    <p className="font-semibold text-white">Play Next</p>
                    <p className="text-[10px] text-neutral-400">
                      Putar tepat setelah lagu saat ini
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleAddQueue}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-white/[0.08] flex items-center gap-3 text-left transition-colors"
                >
                  <span className="text-sm text-purple-400">☰</span>
                  <div>
                    <p className="font-semibold text-white">Add to Queue</p>
                    <p className="text-[10px] text-neutral-400">
                      Masukkan ke akhir daftar antrian
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPlaylistPicker(true)}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-white/[0.08] flex items-center justify-between text-left transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-emerald-400">＋</span>
                    <div>
                      <p className="font-semibold text-white">Add to Playlist</p>
                      <p className="text-[10px] text-neutral-400">
                        Simpan ke playlist pilihanmu
                      </p>
                    </div>
                  </div>
                  <span className="text-neutral-500">›</span>
                </button>

                {activePlaylistId !== null && (
                  <button
                    type="button"
                    onClick={handleRemoveFromPlaylist}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-amber-500/15 flex items-center gap-3 text-left text-amber-300 transition-colors"
                  >
                    <span className="text-sm">−</span>
                    <span>Remove from Playlist</span>
                  </button>
                )}

                <div className="my-1 border-t border-white/10" />

                <button
                  type="button"
                  onClick={handleDelete}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-red-500/15 flex items-center gap-3 text-left text-red-400 transition-colors"
                >
                  <span className="text-sm">🗑</span>
                  <span>Delete from Library</span>
                </button>
              </div>
            ) : (
              /* SUB-MENU PILIH / BUAT PLAYLIST */
              <div className="p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowPlaylistPicker(false)}
                    className="text-xs text-neutral-400 hover:text-white"
                  >
                    ← Kembali
                  </button>
                  <span className="text-xs font-bold text-white">Pilih Playlist</span>
                  <span className="w-10" />
                </div>

                <div className="max-h-40 overflow-y-auto space-y-1">
                  {playlists.length === 0 ? (
                    <p className="text-[11px] text-neutral-400 text-center py-3">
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
                          className="w-full px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-between text-left text-xs transition-colors"
                        >
                          <span className="font-semibold truncate">{pl.name}</span>
                          <span className="text-[10px] text-neutral-400 ml-2 shrink-0">
                            {alreadyIn ? '✓ Ada' : `${pl.trackIds.length} lagu`}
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
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white/[0.07] border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-rose-500 select-text"
                  />
                  <button
                    type="submit"
                    disabled={!newPlaylistName.trim()}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-xs font-bold text-white"
                  >
                    Buat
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