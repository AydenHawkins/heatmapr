import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Heatmappr",
  description: "Heatmap generator",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <nav>
         <Link href="/">Home</Link>
         <Link href="/login">Login</Link>
         <Link href="/heatmap">Heatmap</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
