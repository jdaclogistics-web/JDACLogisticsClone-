<?php

/*
|--------------------------------------------------------------------------
| JDAC franchise panel
|--------------------------------------------------------------------------
| The single place for the brand, the signed-in sample partner, the sidebar
| menu and the page titles. The front end reads all of this from here.
*/

return [

    // phone: JDAC's ONE company contact number, printed on every quotation and payment message.
    'brand' => [
        'name' => 'JDAC',
        'full' => 'JDAC Logistics',
        'tagline' => 'Franchise panel',
        'studio' => 'JDAC Studios',
        'phone' => '+91 94296 94436',
    ],

    // Sample partner. Replace with the logged-in user once login is connected.
    'partner' => [
        'name' => 'Mr. Darshan Soni',
        'initials' => 'DS',
        'role' => 'Franchise',
        'city' => 'Pune',
        'company' => 'Soni Co.',
        'id' => 'JDAC-PUN-0001',
    ],

    // Sidebar menu: group title, icon, and [slug, label] for each item.
    'nav' => [
        ['title' => 'Shipment Booking', 'icon' => 'box', 'items' => [['create-order', 'Add Order'], ['all-orders', 'All Orders'], ['bulk-pickup', 'Bulk Pickup Request'], ['ndr-orders', 'NDR Orders'], ['weight-discrepancies', 'Weight Discrepancies']]],
        ['title' => 'Franchise', 'icon' => 'store', 'items' => [['pickup-requests', 'Pickups'], ['onboard-contacts', 'Onboard Customers'], ['withdrawals', 'Earnings & Withdrawals'], ['onboarding-settings', 'Bank Details'], ['settings', 'Settings']]],
        ['title' => 'Billing', 'icon' => 'bill', 'items' => [['billing-invoice-report', 'Billing Invoices'], ['shipping-charge-report', 'Shipping Charges'], ['passbook', 'Passbook'], ['recharge-history', 'Recharge History']]],
        ['title' => 'COD Management', 'icon' => 'cash', 'items' => [['cod-remittance', 'COD Remittance']]],
        ['title' => 'Customer/Seller', 'icon' => 'users', 'items' => [['customer-list', 'Customer List'], ['warehouse', 'Warehouses'], ['kyc-request', 'Customer KYC']]],
        ['title' => 'Staff Management', 'icon' => 'badge', 'items' => [['staff', 'Staff'], ['role', 'Roles']]],
        ['title' => 'Reports & Support', 'icon' => 'chart', 'items' => [['order-report', 'Reports'], ['support-tickets', 'Support Tickets'], ['other-charges-master', 'Other Charges']]],
    ],

    // Screens that are not in the sidebar, and the sidebar item each one belongs under.
    'parents' => [
        'freight-calculator' => 'create-order',
        'bulk-orders' => 'bulk-pickup',
        'bulk-pickup-requests' => 'bulk-pickup',
        'cod-payout' => 'cod-remittance',
        'user-wise-report' => 'order-report',
        'ndr-report' => 'order-report',
        'pending-customer' => 'kyc-request',
        'approved-customer' => 'kyc-request',
    ],

    // Text shown in the top bar for each screen ('' is the dashboard).
    'titles' => [
        '' => 'Dashboard', 'all-orders' => 'All Orders', 'create-order' => 'New Booking', 'bulk-orders' => 'Bulk Pickup', 'bulk-pickup' => 'Bulk Pickup', 'bulk-pickup-requests' => 'Bulk Pickup Requests',
        'ndr-orders' => 'NDR', 'weight-discrepancies' => 'Weight Discrepancies', 'pickup-requests' => 'Pickups', 'onboard-contacts' => 'Onboard Customers',
        'withdrawals' => 'Earnings', 'onboarding-settings' => 'Bank Details', 'cod-remittance' => 'COD Remittance', 'cod-payout' => 'COD Remittance',
        'customer-list' => 'My Customers', 'warehouse' => 'Warehouses', 'freight-calculator' => 'Shipping Rate Calculator', 'pending-customer' => 'Customer KYC', 'approved-customer' => 'Customer KYC',
        'kyc-request' => 'Customer KYC', 'role' => 'Staff and Roles', 'staff' => 'Staff and Roles', 'order-report' => 'Reports', 'user-wise-report' => 'Reports', 'ndr-report' => 'Reports',
        'passbook' => 'Billing', 'recharge-history' => 'Billing', 'shipping-charge-report' => 'Billing', 'billing-invoice-report' => 'Billing',
        'support-tickets' => 'Support', 'other-charges-master' => 'Other Charges', 'settings' => 'Settings',
    ],

];
