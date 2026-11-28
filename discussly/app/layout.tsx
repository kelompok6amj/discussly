import './globals.css';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';
import ComposerModal from '@/components/ComposerModal';
import LayoutClient from '@/components/LayoutClient';

export const metadata = {
  title: 'Discussly — Where conversations find their depth',
  description: 'A modern social discussion platform for thoughtful threads, communities, and real-time conversation.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t? t==='dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="bg-background text-text-primary min-h-screen antialiased">
        <LayoutClient>
          <Sidebar />
          <div className="min-h-screen md:pl-[76px]">
            <main className="mx-auto min-h-screen w-full max-w-[640px] border-x border-border/80 bg-surface/40 pb-20 md:pb-8">
              {children}
            </main>
          </div>
          <BottomNav />
        </LayoutClient>
      </body>
    </html>
  );
}
