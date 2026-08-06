/**
 * app/dashboard/layout.tsx
 * -------------------------
 * The DASHBOARD SHELL — the frame that wraps every page inside /dashboard/*.
 *
 * This layout provides:
 *  - A collapsible left sidebar with navigation links
 *  - A top bar with a welcome message and theme toggle
 *  - A floating AI chatbot button (bottom-right)
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Upload,
  Bell, Menu, X, History,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ChatbotSidebar from "@/components/ChatbotSidebar";

// ── Sidebar navigation links ───────────────────────────────────────────────────
// Each item defines the URL, icon component, and display label.
const navItems = [
  { to: "/dashboard",               icon: LayoutDashboard, label: "Overview Dashboard"   },
  { to: "/dashboard/upload-report", icon: Upload,           label: "Analyze Report"       },
  { to: "/dashboard/history",       icon: History,          label: "Prediction History"   },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); // current URL path, used to highlight the active nav link

  // ── UI state ─────────────────────────────────────────────────────────────────
  const [sidebarOpen,  setSidebarOpen]  = useState(false); // mobile sidebar open/closed

  return (
    <div className="min-h-screen flex bg-surface-0">

      {/* ── DESKTOP SIDEBAR ──────────────────────────────────────────────────── */}
      {/* Hidden on mobile (lg:flex makes it visible on large screens) */}
      <aside className="hidden lg:flex flex-col w-64 bg-surface-1/40 backdrop-blur-3xl border-r border-hairline relative overflow-hidden">

        {/* Logo + app name */}
        <div className="relative flex items-center gap-3 px-6 py-6 border-b border-white/10 bg-gray-800/80 shadow-[0_4px_30px_rgba(0,0,0,0.1)]">
          <img src="/Logo.jpeg" alt="CardioVision Logo" className="w-9 h-9 relative z-10" />
          <span className="text-lg font-black tracking-wide text-transparent bg-clip-text bg-linear-to-r from-white via-indigo-200 to-cyan-300 drop-shadow-[0_0_8px_rgba(255,255,255,0.3)]">
            CardioVision<br />
            <span className="text-sm font-medium text-cyan-400">Analytics</span>
          </span>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-4 py-6 space-y-2 relative">
          {navItems.map((item) => {
            const isActive = pathname === item.to; // highlight the current page
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`relative group flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-300 z-10 overflow-hidden ${
                  isActive ? "text-cyan-300 font-semibold" : "text-ink-mute hover:text-ink hover:translate-x-1"
                }`}
              >
                {/* Animated background highlight for the active item */}
                {isActive && (
                  <motion.div
                    layoutId="activeNavBackground"
                    className="absolute inset-0 bg-linear-to-r from-primary-500/10 to-transparent border border-primary-500/20 rounded-2xl -z-10"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                {/* Left accent bar for the active item */}
                {isActive && (
                  <motion.div
                    layoutId="activeNavIndicator"
                    className="absolute left-0 top-2 bottom-2 w-1 bg-linear-to-b from-primary-400 to-cyan-400 rounded-r-lg shadow-[0_0_15px_rgba(34,211,238,1)]"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}

                {/* Icon in a small box */}
                <div className={`relative z-10 flex items-center justify-center p-2 rounded-xl transition-all duration-300 ${
                  isActive ? "bg-primary-500/20 text-cyan-300 shadow-[inset_0_0_20px_rgba(34,211,238,0.2)]" : "bg-surface-2 group-hover:bg-surface-3"
                }`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="relative z-10 tracking-wide">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* ── MOBILE SIDEBAR (slide-in overlay) ────────────────────────────────── */}
      {/* Visible only on small screens; appears when the hamburger menu is tapped */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            {/* Dark translucent backdrop — clicking it closes the sidebar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            {/* Sliding sidebar panel */}
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25 }}
              className="fixed left-0 top-0 bottom-0 w-72 z-50 bg-surface-1 border-r border-hairline lg:hidden"
            >
              {/* Mobile sidebar header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-hairline">
                <div className="flex items-center gap-3">
                  <img src="/Logo.jpeg" alt="CardioVision Logo" className="w-7 h-7 rounded-full" />
                  <span className="text-lg font-bold text-transparent bg-clip-text bg-linear-to-r from-indigo-400 to-cyan-400">
                    CardioVision Analytics
                  </span>
                </div>
                <button onClick={() => setSidebarOpen(false)} title="Close Menu" aria-label="Close Menu">
                  <X className="w-5 h-5 text-ink-mute" />
                </button>
              </div>
              {/* Mobile nav links */}
              <nav className="px-3 py-4 space-y-1">
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    href={item.to}
                    onClick={() => setSidebarOpen(false)} // close sidebar when a link is tapped
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      pathname.startsWith(item.to)
                        ? "bg-primary-600/20 text-primary-400"
                        : "text-ink-mute hover:text-ink hover:bg-surface-2"
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.label}
                  </Link>
                ))}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ── MAIN CONTENT AREA ─────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* ── TOP BAR ────────────────────────────────────────────────────────── */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-hairline bg-surface-1/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            {/* Hamburger button — only visible on mobile */}
            <button
              onClick={() => setSidebarOpen(true)}
              title="Open Navigation Menu"
              aria-label="Open Navigation Menu"
              className="lg:hidden text-ink-mute hover:text-ink"
            >
              <Menu className="w-6 h-6" />
            </button>
            {/* Welcome message */}
            <h1 className="text-lg font-semibold text-ink hidden sm:block">
              Welcome back 👋
            </h1>
          </div>

          {/* Right side: theme toggle, notifications */}
          <div className="flex items-center gap-3">
            <ThemeToggle />

            {/* Notification bell with a red dot indicator */}
            <button title="Notifications" aria-label="Notifications" className="relative p-2 text-ink-mute hover:text-ink rounded-lg hover:bg-surface-2 transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary-500 rounded-full" />
            </button>
          </div>
        </header>

        {/* ── PAGE CONTENT ───────────────────────────────────────────────────── */}
        {/* `children` is whatever page is currently being viewed (e.g. dashboard/page.tsx) */}
        <main className="flex-1 p-6 overflow-auto relative">
          {children}
        </main>

        {/* ── AI CHATBOT ─────────────────────────────────────────────────────── */}
        {/* Floating button + slide-in panel in the bottom-right corner */}
        <ChatbotSidebar />
      </div>
    </div>
  );
}
