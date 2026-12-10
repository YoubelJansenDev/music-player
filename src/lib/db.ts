import Dexie, { type EntityTable } from 'dexie';

export interface Track {
  id?: number;
  title: string;
  artist: string;
  album: string;
  duration: number;
  audioBlob: Blob;
  coverBlob?: Blob;
  addedAt: number;
}

export interface Playlist {
  id?: number;
  name: string;
  trackIds: number[];
  createdAt: number;
}

export interface AppSetting {
  key: string;
  type: 'default' | 'color' | 'gradient' | 'image';
  value?: string;
  imageBlob?: Blob;
}

const db = new Dexie('IpodLocalPlayerDB') as Dexie & {
  tracks: EntityTable<Track, 'id'>;
  playlists: EntityTable<Playlist, 'id'>;
  settings: EntityTable<AppSetting, 'key'>;
};

db.version(1).stores({
  tracks: '++id, title, artist, album, addedAt',
});

db.version(2).stores({
  tracks: '++id, title, artist, album, addedAt',
  playlists: '++id, name, createdAt',
});

db.version(3).stores({
  tracks: '++id, title, artist, album, addedAt',
  playlists: '++id, name, createdAt',
  settings: 'key',
});

export { db };