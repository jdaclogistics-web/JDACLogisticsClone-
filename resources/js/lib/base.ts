// Values sent by Laravel (resources/views/app.blade.php, filled from config/panel.php).
type Panel = {
  base: string;
  brand: { name: string; full: string; tagline: string; studio: string; phone: string };
  partner: { name: string; initials: string; role: string; city: string; company: string; id: string };
  nav: { title: string; icon: string; items: [slug: string, label: string][] }[];
  parents: Record<string, string>;
  titles: Record<string, string>;
};
declare global { interface Window { JDAC: Panel } }
export const panel: Panel = window.JDAC;
// The folder the app is served from ("" when it is at the domain root).
export const BASE = panel.base ?? "";
