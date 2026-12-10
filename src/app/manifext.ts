import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Nocturne Music',
    short_name: 'Nocturne',
    description: 'Offline local music player bergaya Nocturne & Vinyl',
    start_url: '/',
    display: 'standalone',
    background_color: '#111114',
    theme_color: '#111114',
  };
}