import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from 'next/link';
import "./globals.css";
import "leaflet/dist/leaflet.css";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FixMyWard | Direct Civic Action & RTI Portal",
  description: "Report civic issues, track resolution progress on real-time maps, and generate official RTI letters dynamically.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} min-h-full flex flex-col`}>
        {/* Modern Navigation Header */}
        <header className="sticky top-0 z-[1000] glass border-b border-white/10 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-500/20 text-lg">
              F
            </div>
            <div>
              <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400 text-xl tracking-tight">
                FixMyWard
              </span>
              <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-widest text-violet-400 ml-2 border border-violet-500/30 px-1.5 py-0.5 rounded-full">
                Active Ward Portal
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-6">
            <Link 
              href="/" 
              className="text-sm font-semibold text-gray-300 hover:text-white transition-colors duration-200"
            >
              Dashboard
            </Link>
            <Link 
              href="/rti" 
              className="text-sm font-semibold text-gray-300 hover:text-white transition-colors duration-200 bg-violet-600/30 hover:bg-violet-600/50 px-4 py-2 rounded-lg border border-violet-500/20"
            >
              RTI Generator
            </Link>
          </nav>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </body>
    </html>
  );
}
