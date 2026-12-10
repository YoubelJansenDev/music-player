import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PlayerProvider } from '@/context/PlayerContext';
import { OfflineRegister } from '@/components/OfflineRegister';

export const metadata: Metadata = {
  title: 'iPod & Vinyl Music Player',
  description: 'Offline Local MP3 Player dengan tema Modern, Vinyl, dan iPod Classic',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#121217',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="bg-[#0e0e13] text-white antialiased select-none">
        <OfflineRegister />
        <PlayerProvider>{children}</PlayerProvider>
      </body>
    </html>
  );
}