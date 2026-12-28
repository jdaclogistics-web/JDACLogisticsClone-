// The sidebar menu and page titles are set in config/panel.php.
import { panel } from "./base";
export type NavGroup = { title: string; icon: string; items: [slug: string, label: string][] };
export const nav: NavGroup[] = panel.nav;
// Screens that are not in the sidebar, and the sidebar item each one belongs under.
export const parents: Record<string, string> = panel.parents;
export const slugs = [...nav.flatMap((g) => g.items.map((i) => i[0])), ...Object.keys(parents)];
// Text shown in the top bar for each screen.
export const titles: Record<string, string> = panel.titles;
