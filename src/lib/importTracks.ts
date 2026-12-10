import { parseBlob } from 'music-metadata';
import { db } from './db';

export async function importAudioFiles(files: FileList | File[]): Promise<number> {
  const audioFiles = Array.from(files).filter(
    (file) =>
      file.type.startsWith('audio/') ||
      file.name.toLowerCase().endsWith('.mp3') ||
      file.name.toLowerCase().endsWith('.m4a')
  );

  let importedCount = 0;

  for (const file of audioFiles) {
    let title = file.name.replace(/\.[^/.]+$/, '');
    let artist = 'Unknown Artist';
    let album = 'Unknown Album';
    let duration = 0;
    let coverBlob: Blob | undefined;

    try {
      const metadata = await parseBlob(file);

      if (metadata.common.title?.trim()) {
        title = metadata.common.title.trim();
      }
      if (metadata.common.artist?.trim()) {
        artist = metadata.common.artist.trim();
      }
      if (metadata.common.album?.trim()) {
        album = metadata.common.album.trim();
      }
      if (metadata.format.duration) {
        duration = metadata.format.duration;
      }

      const picture = metadata.common.picture?.[0];
      if (picture) {
        coverBlob = new Blob([new Uint8Array(picture.data)], {
          type: picture.format || 'image/jpeg',
        });
      }
    } catch (err) {
      console.warn(`Tag ID3 tidak terbaca untuk ${file.name}, pakai nama file.`, err);
    }

    await db.tracks.add({
      title,
      artist,
      album,
      duration,
      audioBlob: file,
      coverBlob,
      addedAt: Date.now(),
    });

    importedCount++;
  }

  return importedCount;
}