import { createInertiaApp } from "@inertiajs/react";
import { createRoot } from "react-dom/client";
import Screen from "@/pages/Screen";

createInertiaApp({
  resolve: () => Screen,
  setup({ el, App, props }) { createRoot(el!).render(<App {...props} />); },
  progress: { color: "#f15a24" },
});
