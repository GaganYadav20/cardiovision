/**
 * app/dashboard/layout.tsx
 * -------------------------
 * The DASHBOARD SHELL — Top Navigation Bar without left sidebar.
 *
 * Includes:
 *  - Top Navigation Bar containing Brand Logo, Navigation Links, Welcome Greeting, Theme Toggle & Notifications
 *  - Responsive Mobile Navigation Dropdown
 *  - Floating AI Chatbot Button
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Upload,
  Bell, Menu, X, History,
  User, LogOut
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ChatbotSidebar from "@/components/ChatbotSidebar";

// ── Navigation items (formerly in sidebar) ──────────────────────────────────
const navItems = [
  { to: "/dashboard",               icon: LayoutDashboard, label: "Overview Dashboard" },
  { to: "/dashboard/upload-report", icon: Upload,           label: "Analyze Report"     },
  { to: "/dashboard/history",       icon: History,          label: "Prediction History" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-surface-0">

      {/* ── TOP NAVBAR ────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-surface-1/80 backdrop-blur-xl border-b border-hairline px-4 md:px-8 py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

          {/* 1. Left: Brand Logo & Title */}
          <Link href="/dashboard" className="flex items-center gap-3 group shrink-0">
            <div className="relative flex items-center justify-center p-1.5 rounded-xl bg-surface-2 group-hover:bg-surface-3 transition-colors">
              <img src="/Logo.jpeg" alt="CardioVision Logo" className="w-8 h-8 rounded-lg object-cover" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-black tracking-wide text-transparent bg-clip-text bg-linear-to-r from-white via-indigo-200 to-cyan-300 drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]">
                CardioVision
              </span>
              <span className="text-xs font-semibold text-cyan-400 -mt-1 tracking-wider">
                Analytics
              </span>
            </div>
          </Link>

          {/* 2. Center: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5 p-1 rounded-2xl bg-surface-2/60 border border-hairline/60 backdrop-blur-md">
            {navItems.map((item) => {
              const isActive = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all duration-300 ${
                    isActive
                      ? "text-cyan-300 font-semibold"
                      : "text-ink-mute hover:text-ink hover:bg-surface-3/50"
                  }`}
                >
                  {/* Active highlight background pill */}
                  {isActive && (
                    <motion.div
                      layoutId="activeTopNavBackground"
                      className="absolute inset-0 bg-linear-to-r from-primary-500/20 to-cyan-500/20 border border-cyan-500/30 rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.15)] -z-10"
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}

                  <item.icon className={`w-4 h-4 transition-colors ${isActive ? "text-cyan-400" : "text-ink-mute"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* 3. Right: Greeting, Theme Toggle, Notifications, Mobile Toggle */}
          <div className="flex items-center gap-3">
            {/* Welcome greeting */}
            <span className="text-sm font-medium text-ink hidden lg:inline-block">
              Welcome back 👋
            </span>

            <div className="h-4 w-px bg-hairline hidden lg:block" />

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Notification Bell */}
            <button
              title="Notifications"
              aria-label="Notifications"
              className="relative p-2 text-ink-mute hover:text-ink rounded-xl hover:bg-surface-2 transition-colors border border-transparent hover:border-hairline"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cyan-400 rounded-full shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
            </button>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                title="Profile"
                className="flex items-center justify-center w-9 h-9 rounded-full bg-surface-2 hover:bg-surface-3 border border-hairline hover:border-cyan-400/50 transition-colors focus:outline-hidden focus:ring-2 focus:ring-cyan-500/30 ml-1"
              >
                <User className="w-5 h-5 text-ink-mute group-hover:text-ink" />
              </button>
              
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-3 w-48 rounded-xl bg-surface-1 border border-hairline shadow-[0_10px_30px_rgba(0,0,0,0.3)] backdrop-blur-xl overflow-hidden z-50"
                  >
                    <div className="p-3 border-b border-hairline/60">
                      <p className="text-sm font-semibold text-ink">My Account</p>
                    </div>
                    <div className="p-1.5">
                      <button
                        onClick={() => {
                          localStorage.removeItem("token");
                          window.location.href = "/";
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-lg transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Hamburger Toggle Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              title="Toggle Menu"
              aria-label="Toggle Menu"
              className="md:hidden p-2 text-ink-mute hover:text-ink rounded-xl bg-surface-2 hover:bg-surface-3 transition-colors border border-hairline"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* ── RESPONSIVE MOBILE MENU DROPDOWN ───────────────────────────────── */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden border-t border-hairline/60 mt-3 pt-3"
            >
              <nav className="flex flex-col gap-1 pb-2">
                {navItems.map((item) => {
                  const isActive = pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? "bg-primary-500/15 text-cyan-300 font-semibold border border-primary-500/30"
                          : "text-ink-mute hover:text-ink hover:bg-surface-2"
                      }`}
                    >
                      <item.icon className={`w-5 h-5 ${isActive ? "text-cyan-400" : "text-ink-mute"}`} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── PAGE CONTENT ───────────────────────────────────────────────────── */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-8 overflow-auto relative">
        {children}
      </main>

      {/* ── AI CHATBOT ─────────────────────────────────────────────────────── */}
      <ChatbotSidebar />

    </div>
  );
}
