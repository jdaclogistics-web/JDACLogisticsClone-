# JDAC freight dashboard

    npm install
    npm run dev

Open http://localhost:3000.

- `lib/brand.ts`: name, tagline and sample partner. The logo is `public/logo.png`; the tab icon is `app/icon.svg`.
- `app/globals.css`: brand colours, first lines.
- `lib/data.ts`: sample cities, sellers and shipments.
- `lib/nav.ts`: sidebar menu and page titles.
- `lib/pages.ts`: filters, columns and sample rows for each table page.
- `lib/rates.ts`: sample carrier rates.
- `components/Store.tsx`: wallet figures and the message bar. Connect your API here.

All data is sample data and the action buttons are not connected to a server yet.
