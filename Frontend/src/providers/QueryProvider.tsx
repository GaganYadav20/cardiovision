/**
 * providers/QueryProvider.tsx
 * ----------------------------
 * Wraps the entire app in React Query's provider so that any component
 * can use the `useQuery` and `useMutation` hooks to fetch data.
 *
 * What is React Query?
 *   A library that handles server-state (data fetched from an API).
 *   It automatically handles loading states, caching, and re-fetching
 *   so you don't have to write that logic yourself.
 *
 * The `QueryClient` is the internal cache object. We create it inside
 * a `useState` so it is only created once and is not recreated on re-renders.
 */
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  // Create the React Query client once when the component first renders.
  // All API cache and configuration lives inside this object.
  const [queryClient] = useState(() => new QueryClient());

  return (
    // Make the queryClient available to every child component
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
