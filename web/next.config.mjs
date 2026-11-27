/** @type {import('next').NextConfig} */

// Static export is applied ONLY for the production build (via `npm run build`, which sets
// NEXT_EXPORT=true). In dev we run a normal server — `output: "export"` + trailingSlash in dev
// triggers App Router HMR bugs (NotFound / "removeChild" crashes) and redirect indirection.
const isExport = process.env.NEXT_EXPORT === "true";

const nextConfig = {
  ...(isExport ? { output: "export", trailingSlash: true } : {}),
  images: { unoptimized: true },
};

export default nextConfig;
