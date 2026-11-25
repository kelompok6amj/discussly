import './globals.css';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';

export const metadata = {
  title: 'Discussly — Web Forum Discussion Platform',
  description: 'Minimalist social discussion and thread-based forum platform.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-background text-text-primary min-h-screen">
        <div className="flex justify-center min-h-screen">
          {/* Fixed Left Sidebar on desktop */}
          <Sidebar />

          {/* Main Feed Container (max 680px) */}
          <main className="w-full max-w-[680px] min-h-screen md:ml-64 border-x border-border pb-16 md:pb-6">
            {children}
          </main>
        </div>

        {/* Mobile bottom navigation */}
        <BottomNav />
      </body>
    </html>
  );
}
