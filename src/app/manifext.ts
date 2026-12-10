import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'iPod Local Player',
    short_name: 'iPod',
    description: 'Local MP3 player bergaya iPod Classic',
    start_url: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#171717',
  };
}