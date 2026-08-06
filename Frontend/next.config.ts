import type { NextConfig } from "next";
import path from "path";
import fs from "fs";

// Load only public (NEXT_PUBLIC_*) variables from the root .env.
// Server-only secrets must NEVER be inlined into the client bundle.
const rootEnvPath = path.resolve(process.cwd(), "../.env");
const envVars: Record<string, string> = {};

if (fs.existsSync(rootEnvPath)) {
  const envContent = fs.readFileSync(rootEnvPath, "utf8");
  envContent.split("\n").forEach((line) => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match && match[1].trim().startsWith("NEXT_PUBLIC_")) {
      envVars[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, "");
    }
  });
}

const nextConfig: NextConfig = {
  env: envVars,
};

export default nextConfig;
