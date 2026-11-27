import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'Huntly — Stop Refreshing Job Boards. Get Alerted in 5 Mins.',
  description:
    'Huntly monitors company career pages directly, scores matches against your resume with AI, and pings your Telegram within 5 minutes of posting. 1-click tailored resumes and interview coaching included.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas-light dark:bg-canvas-dark text-zinc-900 dark:text-zinc-100 antialiased selection:bg-emerald-500/20 selection:text-emerald-600 dark:selection:text-emerald-400">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
