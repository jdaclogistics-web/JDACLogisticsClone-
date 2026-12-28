<!DOCTYPE html>
<html lang="en-IN">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ config('panel.brand.full') }} | {{ config('panel.brand.tagline') }}</title>
    <meta name="description" content="JDAC Logistics franchise panel">
    <link rel="icon" type="image/svg+xml" href="{{ asset('icon.svg') }}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hind:wght@400;500;600;700&family=Lexend:wght@500;600;700;800&display=swap">
    {{-- Brand, partner and menu come from config/panel.php --}}
    @php
        $panel = [
            'base' => rtrim(request()->getBasePath(), '/'),
            'brand' => config('panel.brand'),
            'partner' => config('panel.partner'),
            'nav' => config('panel.nav'),
            'parents' => config('panel.parents'),
            'titles' => config('panel.titles'),
        ];
    @endphp
    <script>window.JDAC = {{ Illuminate\Support\Js::from($panel) }};</script>
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.tsx'])
    @inertiaHead
</head>
<body>
    @inertia
</body>
</html>
