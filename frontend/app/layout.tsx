import type { Metadata } from 'next';
import { IBM_Plex_Serif, Mona_Sans } from 'next/font/google';
import Navbar from '@/components/Navbar';
import AuthModal from '@/components/AuthModal';
import { AuthProvider } from '@/context/AuthContext';
import { SubscriptionProvider } from '@/context/SubscriptionContext';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';

const ibmPlexSerif = IBM_Plex_Serif({
  variable: '--font-ibm-plex-serif',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const monaSans = Mona_Sans({
  variable: '--font-mona-sans',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Bookified - AI Voice Book Companion',
  description:
    'Transform your books into interactive AI conversations. Upload PDFs, and discuss your books using natural voice.',
  icons: {
    icon: '/assets/logo.png',
    shortcut: '/assets/logo.png',
    apple: '/assets/logo.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${ibmPlexSerif.variable} ${monaSans.variable} relative font-sans antialiased`}
      >
        <AuthProvider>
          <SubscriptionProvider>
            <Navbar />
            <div className="pt-20 min-h-screen">
              {children}
            </div>
            <AuthModal />
            <Toaster richColors position="top-right" />
          </SubscriptionProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
