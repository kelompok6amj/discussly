import './globals.css';
import { Crimson_Pro, Lato, Spline_Sans_Mono } from 'next/font/google';
import AppShell from '@/components/AppShell';

const crimsonPro = Crimson_Pro({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const lato = Lato({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['400', '700'],
  display: 'swap',
});

const splineSansMono = Spline_Sans_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

export const metadata = {
  title: 'Discussly: Where conversations find their depth',
  description: 'Forum kampus Universitas Gadjah Mada. Tempat ngobrol kampus dan Indonesia, dari trending topik sampai tugas kuliah.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`${crimsonPro.variable} ${lato.variable} ${splineSansMono.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');var d=t? t==='dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`,
          }}
        />
      </head>
      <body className="bg-background font-body text-text-primary min-h-screen antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
