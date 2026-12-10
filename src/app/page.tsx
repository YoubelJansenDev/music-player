import { MusicPlayerShell } from '@/components/MusicPlayerShell';

export default function HomePage() {
  return (
    <main className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_#241630_0%,_#111118_55%,_#09090d_100%)] p-3 overflow-y-auto">
      <MusicPlayerShell />
    </main>
  );
}