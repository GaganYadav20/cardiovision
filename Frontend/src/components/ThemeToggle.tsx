/**
 * components/ThemeToggle.tsx
 * ---------------------------
 * A button that switches the app between light mode and dark mode.
 *
 * How it works:
 *  1. useTheme() from next-themes gives us the current theme ("light"/"dark")
 *     and a setTheme() function to change it.
 *  2. Clicking the button flips the theme.
 *  3. The library saves the preference to localStorage so it persists
 *     across page refreshes.
 *
 * The `mounted` guard:
 *   On the server (SSR), we don't know the user's theme preference yet.
 *   To prevent a visible flash or hydration mismatch, we render an empty
 *   placeholder until the component mounts in the browser.
 */
"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  // `mounted` starts as false during server rendering.
  // It becomes true after the component loads in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Show an invisible placeholder while the theme hasn't loaded yet.
  // This prevents a flash where the wrong icon appears briefly.
  if (!mounted) return <div className="w-9 h-9" />;

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="p-2 rounded-sm bg-surface-soft dark:bg-canvas-night-soft text-ink hover:bg-hairline dark:hover:bg-hairline-strong transition-colors border border-hairline dark:border-hairline-strong flex items-center justify-center"
      aria-label="Toggle theme" // accessibility: screen readers announce this label
    >
      {/* Show Sun icon in dark mode (clicking will switch to light) */}
      {/* Show Moon icon in light mode (clicking will switch to dark) */}
      {theme === "dark"
        ? <Sun  size={20} className="text-on-dark" />
        : <Moon size={20} />
      }
    </button>
  );
}
