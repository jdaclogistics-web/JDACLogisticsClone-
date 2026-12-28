<?php

use App\Http\Controllers\PanelController;
use Illuminate\Support\Facades\Route;

Route::get('/', [PanelController::class, 'dashboard'])->name('dashboard');

// Public pages sent to customers.
Route::get('/track', [PanelController::class, 'track'])->name('track');
Route::get('/kyc', [PanelController::class, 'kyc'])->name('kyc');

// Every other panel screen. The allowed addresses come from config/panel.php.
Route::get('/{slug}', [PanelController::class, 'show'])->name('screen');
