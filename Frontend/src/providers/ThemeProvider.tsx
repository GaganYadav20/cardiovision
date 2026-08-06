/**
 * providers/ThemeProvider.tsx
 * ----------------------------
 * Wraps the app so that dark/light mode works everywhere.
 *
 * What is next-themes?
 *   A library that manages a "theme" class on the <html> element.
 *   When the theme is "dark", it adds class="dark" to <html>, which
 *   activates all the `.dark { ... }` CSS rules in globals.css.
 *   When "light", those rules are ignored and the default styles apply.
 *
 * This file is just a thin wrapper around the library's ThemeProvider
 * so we can use it in our own "use client" component tree.
 */
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { type ThemeProviderProps } from "next-themes";

// Re-export as our own ThemeProvider so the import path stays consistent
// and we can add customisations here later if needed.
export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    // Pass all props (like defaultTheme="light") straight through to the library
    <NextThemesProvider {...props}>
      {children}
    </NextThemesProvider>
  );
}
