/**
 * app/layout.tsx
 * --------------
 * The ROOT LAYOUT — wraps every single page in the application.
 *
 * Next.js automatically applies this layout to all routes. Anything
 * rendered here appears on every page (like fonts, global styles,
 * and context providers).
 *
 * What this layout does:
 *  1. Sets the page <title> and meta description (for SEO / browser tab)
 *  2. Loads the Inter font from Google Fonts
 *  3. Imports the global CSS styles (globals.css)
 *  4. Wraps everything in:
 *     - ThemeProvider  → enables dark/light mode switching
 *     - QueryProvider  → enables React Query data fetching in all pages
 */

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/providers/QueryProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import AuthProvider from "@/components/AuthProvider";

// Load Inter from Google Fonts and expose it as a CSS variable "--font-inter"
// so we can reference it in globals.css
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Page metadata — Next.js puts these in <head> automatically
export const metadata: Metadata = {
  title:       "CardioVision — Cardiac Health Workspace",
  description: "Advanced CardioVision analytics with predictive health monitoring and explainable AI.",
  icons: {
    icon: "/Logo.jpeg", // shown in the browser tab
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: next-themes changes the class on <html> client-side
    // (e.g. adds class="dark"). Without this flag, React would log a hydration
    // mismatch warning because the server-rendered HTML has no class on <html>.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${inter.variable} font-sans antialiased min-h-screen bg-canvas text-ink transition-colors duration-300`}
      >
        {/* ThemeProvider: reads/saves the theme preference (light/dark) */}
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          {/* AuthProvider: manages global authentication state */}
          <AuthProvider>
            {/* QueryProvider: sets up the React Query cache for data fetching */}
            <QueryProvider>
              {children}
            </QueryProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
