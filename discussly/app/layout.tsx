import './globals.css';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';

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
        <div className="min-h-screen md:pl-64">
          <Sidebar />
          <div className="mx-auto flex w-full max-w-[1240px] justify-center gap-6 px-0 md:px-6">
            <main className="min-h-screen w-full max-w-[720px] border-x border-border/80 bg-surface/40 pb-20 md:pb-8">
              {children}
            </main>
            <aside className="hidden xl:block w-[300px] py-6">
              <div className="sticky top-6 space-y-4">
                <div className="card p-5">
                  <div className="text-sm font-semibold text-text-primary">Discussly</div>
                  <p className="mt-2 text-sm leading-relaxed text-text-muted">
                    Thoughtful threads, clear conversations, and a calmer social space.
                  </p>
                </div>
                <div className="card p-5">
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-text-faint">Platform</div>
                  <div className="mt-3 space-y-2 text-sm text-text-secondary">
                    <div>Threads & replies</div>
                    <div>Communities through conversation</div>
                    <div>Built for clarity, not noise</div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
        <BottomNav />
      </body>
    </html>
  );
}
