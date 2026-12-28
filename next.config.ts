import type { NextConfig } from "next";

// For GitHub Pages, build with PAGES_BASE set to "/<repo name>". Local dev needs nothing.
// For a plain web server at the site root (or its own subdomain), build with STATIC_ROOT=1: it writes the same static HTML site into out/ with no path prefix.
const base = process.env.PAGES_BASE || "", stat = !!base || !!process.env.STATIC_ROOT;
const config: NextConfig = {
  output: stat ? "export" : undefined,
  basePath: base,
  trailingSlash: stat,
  env: { NEXT_PUBLIC_BASE_PATH: base },
};
export default config;
