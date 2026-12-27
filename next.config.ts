import type { NextConfig } from "next";

// For GitHub Pages, build with PAGES_BASE set to "/<repo name>". Local dev needs nothing.
const base = process.env.PAGES_BASE || "";
const config: NextConfig = {
  output: base ? "export" : undefined,
  basePath: base,
  trailingSlash: !!base,
  env: { NEXT_PUBLIC_BASE_PATH: base },
};
export default config;
