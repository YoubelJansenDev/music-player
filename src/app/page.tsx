import { IpodClassic } from '@/components/IpodClassic';

export default function HomePage() {
  return (
    <main className="h-[100dvh] w-full flex flex-col items-center justify-center bg-[radial-gradient(circle_at_top,_#2a2c32_0%,_#111215_60%,_#09090b_100%)] p-3 overflow-hidden">
      <IpodClassic />
    </main>
  );
}