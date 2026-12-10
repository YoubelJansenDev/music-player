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

const db = new Dexie('IpodLocalPlayerDB') as Dexie & {
  tracks: EntityTable<Track, 'id'>;
};

// Hanya field yang perlu dicari/diurutkan yang ditulis di index.
// audioBlob dan coverBlob tetap tersimpan otomatis di dalam record.
db.version(1).stores({
  tracks: '++id, title, artist, album, addedAt',
});

export { db };