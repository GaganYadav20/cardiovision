/**
 * utils.ts
 * --------
 * Small helper functions used across the whole app.
 *
 * Helpers here:
 *  - cn()              → merge Tailwind class names safely
 *  - formatDate()      → turn a date into "Aug 5, 2026"
 *  - formatDateTime()  → turn a date into "Aug 5, 2026, 05:30 PM"
 *  - getRiskColor()    → get a hex colour for a risk level (used in charts)
 *  - getRiskBadgeClass() → get a CSS class for a coloured pill badge
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * cn() — Class Name helper
 * ------------------------
 * Combines multiple Tailwind class strings and resolves conflicts.
 *
 * Example:
 *   cn("px-4 py-2", isActive && "bg-blue-500", "px-6")
 *   → "py-2 bg-blue-500 px-6"   (px-4 is overridden by px-6)
 *
 * Without this helper, duplicate Tailwind classes can fight each other
 * and produce unexpected results.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * formatDate() — Short date string
 * ---------------------------------
 * Converts a date value into a readable "Month Day, Year" string.
 *
 * Example:
 *   formatDate("2026-08-05T17:00:00Z") → "Aug 5, 2026"
 */
export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    year:  "numeric",
    month: "short",
    day:   "numeric",
  });
}

/**
 * formatDateTime() — Full date + time string
 * -------------------------------------------
 * Converts a date value into a readable "Month Day, Year, HH:MM AM/PM" string.
 *
 * Example:
 *   formatDateTime("2026-08-05T17:00:00Z") → "Aug 5, 2026, 05:00 PM"
 *
 * Used in the Prediction History table to show when each prediction was made.
 */
export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString("en-US", {
    year:   "numeric",
    month:  "short",
    day:    "numeric",
    hour:   "2-digit",
    minute: "2-digit",
  });
}

/**
 * getRiskColor() — Risk level hex colour
 * ----------------------------------------
 * Returns a hex colour code matching the cardiac risk category.
 * Used when drawing chart segments or progress bars.
 *
 * LOW      → green  (#22c55e)
 * MODERATE → amber  (#f59e0b)
 * HIGH     → red    (#ef4444)
 * CRITICAL → dark red (#dc2626)
 * unknown  → grey   (#6b7280)
 */
export function getRiskColor(category: string): string {
  switch (category?.toUpperCase()) {
    case "LOW":      return "#22c55e";
    case "MODERATE": return "#f59e0b";
    case "HIGH":     return "#ef4444";
    case "CRITICAL": return "#dc2626";
    default:         return "#6b7280"; // fallback grey for unknown categories
  }
}

/**
 * getRiskBadgeClass() — Risk badge CSS class
 * -------------------------------------------
 * Returns a CSS class name (defined in globals.css) that styles a
 * coloured pill/badge showing the risk category.
 *
 * Example usage in JSX:
 *   <span className={`px-3 py-1 rounded-full text-xs ${getRiskBadgeClass(pred.riskCategory)}`}>
 *     HIGH
 *   </span>
 *
 * The actual colours are defined in globals.css:
 *   .badge-low      → green background
 *   .badge-moderate → amber background
 *   .badge-high     → red background
 *   .badge-critical → dark red background
 */
export function getRiskBadgeClass(category: string): string {
  switch (category?.toUpperCase()) {
    case "LOW":      return "badge-low";
    case "MODERATE": return "badge-moderate";
    case "HIGH":     return "badge-high";
    case "CRITICAL": return "badge-critical";
    default:         return ""; // no special styling for unknown categories
  }
}
