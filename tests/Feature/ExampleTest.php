<?php

namespace Tests\Feature;

use App\Http\Controllers\PanelController;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_dashboard_and_public_pages_open(): void
    {
        foreach (['/', '/track', '/kyc'] as $path) {
            $this->get($path)->assertOk();
        }
    }

    public function test_every_menu_screen_opens(): void
    {
        foreach (PanelController::slugs() as $slug) {
            $this->get('/'.$slug)->assertOk();
        }
    }

    public function test_unknown_address_is_not_found(): void
    {
        $this->get('/no-such-screen')->assertNotFound();
    }
}
