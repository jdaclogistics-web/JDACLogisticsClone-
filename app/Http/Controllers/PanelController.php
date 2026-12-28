<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class PanelController extends Controller
{
    /** Every panel screen address, taken from the menu in config/panel.php. */
    public static function slugs(): array
    {
        $menu = collect(config('panel.nav'))->flatMap(fn ($group) => array_column($group['items'], 0));

        return $menu->merge(array_keys(config('panel.parents')))->all();
    }

    public function dashboard(): Response
    {
        return Inertia::render('Screen', ['slug' => '']);
    }

    public function show(string $slug): Response
    {
        abort_unless(in_array($slug, self::slugs(), true), 404);

        return Inertia::render('Screen', ['slug' => $slug]);
    }

    /** Public shipment tracking page (no menu, no login). */
    public function track(): Response
    {
        return Inertia::render('Screen', ['slug' => 'track']);
    }

    /** Public customer KYC link page (no menu, no login). */
    public function kyc(): Response
    {
        return Inertia::render('Screen', ['slug' => 'kyc']);
    }
}
