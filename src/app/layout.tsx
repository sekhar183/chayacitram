import type { Metadata } from 'next';
import './globals.css';
import AuthProvider from '@/components/layout/AuthProvider';
import Sidebar from '@/components/layout/Sidebar';

export const metadata: Metadata = {
  title: 'Photo Library',
  description: 'Personal photo management app',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-gray-100 flex h-screen overflow-hidden">
        <AuthProvider>
          <Sidebar />
          <main className="flex-1 overflow-y-auto">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
