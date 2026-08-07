"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
    const token = localStorage.getItem("token");
    
    // Protected routes logic
    if (!token && pathname !== "/login" && pathname !== "/") {
      router.push("/login");
    } else if (token && pathname === "/login") {
      router.push("/dashboard");
    }
  }, [pathname, router]);

  // Prevent flash of unprotected content
  if (!mounted) return null;

  return <>{children}</>;
}
