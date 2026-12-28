# JDAC franchise panel (Laravel)

The JDAC franchise panel running on Laravel 13 (PHP 8.3+). Converted from the Next.js project on the `boss-dev` branch.

## Run it on your PC

    composer install
    copy .env.example .env        (Mac/Linux: cp .env.example .env)
    php artisan key:generate
    php artisan serve

Open http://127.0.0.1:8000.

No database and no Node.js are needed to run it: the built screens are already in `public/build`.

## Put it live (Hostinger or any PHP hosting)

1. Upload the project (or connect this branch with Git in hPanel).
2. Point the domain or subdomain to the `public` folder.
3. Run `composer install --no-dev` and create `.env` from `.env.example` with `APP_ENV=production`, `APP_DEBUG=false`, your `APP_URL`, and an `APP_KEY` (`php artisan key:generate`).

## Where things are

| What | File |
| --- | --- |
| Brand name, company phone, sample partner, sidebar menu, page titles | `config/panel.php` |
| Page addresses (routes) | `routes/web.php` |
| Controller that opens each screen | `app/Http/Controllers/PanelController.php` |
| HTML shell (fonts, title, icon) | `resources/views/app.blade.php` |
| Screens | `resources/js/components/` |
| Which address opens which screen | `resources/js/pages/Screen.tsx` |
| Sample data (cities, customers, shipments, rates) | `resources/js/lib/` |
| Colours and styling | `resources/css/app.css` |
| Logo and invoice/card reader files | `public/logo.png`, `public/mark.png`, `public/ocr/` |

## Changing a screen

The screens are React components rendered by Laravel through Inertia. After editing anything in `resources/js` or `resources/css`:

    npm install        (first time only)
    npm run build

or `npm run dev` together with `php artisan serve` for live reload while working.

## Not connected yet

All data is sample data kept in the browser, exactly as in the Next.js version. Login, database tables and the wallet, booking and transporter APIs still have to be connected; `routes/web.php` and `PanelController` are the place to add them.
