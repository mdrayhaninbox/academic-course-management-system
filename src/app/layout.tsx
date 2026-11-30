import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Academic & Course Management System | 6-Month Executive Console',
  description:
    'Complete 6-Month Academic & Course Management System synchronized with Excel 2021 & Firebase Cloud Firestore (5 Main Courses, 2 Short Courses, 5 Classrooms, 3,258 Classes, TOC & Conflict Engine).'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-sky-200 selection:text-slate-900">{children}</body>
    </html>
  );
}
