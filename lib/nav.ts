export type NavGroup = { title: string; icon: string; items: [slug: string, label: string][] };
export const nav: NavGroup[] = [
  { title: "Shipment Booking", icon: "box", items: [["all-orders", "All Orders"], ["bulk-orders", "Bulk Orders"], ["bulk-pickup", "Bulk Pickup"], ["bulk-pickup-requests", "Bulk Pickup Requests"], ["ndr-orders", "NDR Orders"], ["weight-discrepancies", "Weight Discrepancies"]] },
  { title: "Hyperlocal", icon: "bike", items: [["hyperlocal-dashboard", "Dashboard"], ["hyperlocal-add-order", "Add Order"], ["hyperlocal-orders", "Orders"], ["hyperlocal-downloads", "Download Center"]] },
  { title: "Franchise", icon: "store", items: [["pickup-requests", "Pickup Requests"], ["onboard-contacts", "Onboard / Contacts"], ["withdrawals", "Remittance / Withdrawals"], ["onboarding-settings", "Onboarding Settings"]] },
  { title: "COD Management", icon: "cash", items: [["cod-remittance", "COD Remittance"], ["cod-payout", "COD Payout"]] },
  { title: "Customer/Seller", icon: "users", items: [["customer-list", "Customer List"], ["warehouse", "Warehouse"], ["freight-calculator", "Freight Calculator"], ["pending-customer", "Pending Customer"], ["approved-customer", "Approved Customer"], ["kyc-request", "KYC Request"]] },
  { title: "Staff Management", icon: "badge", items: [["role", "Role"], ["staff", "Staff"]] },
  { title: "Analytics & Support", icon: "chart", items: [["order-report", "Order Report"], ["user-wise-report", "User Wise Report"], ["ndr-report", "NDR Report"], ["passbook", "Passbook"], ["recharge-history", "Recharge History"], ["shipping-charge-report", "Shipping Charge Report"], ["billing-invoice-report", "Billing Invoice Report"], ["support-tickets", "Support Tickets"], ["other-charges-master", "Other Charges Master"]] },
];
// Screens that are not in the sidebar, and the sidebar item each one belongs under.
export const parents: Record<string, string> = { "create-order": "all-orders" };
export const slugs = [...nav.flatMap((g) => g.items.map((i) => i[0])), ...Object.keys(parents)];

// Text shown in the top bar for each screen.
const P = "JDAC Logistics · Seller Panel · ";
export const titles: Record<string, string> = {
  "": "Dashboard", "hyperlocal-dashboard": "Hyperlocal Dashboard", "hyperlocal-add-order": "Hyperlocal · Create Order", "hyperlocal-orders": "Hyperlocal Orders", "hyperlocal-downloads": "Hyperlocal · Download Center",
  "all-orders": "Order", "create-order": "ADMIN PANEL", "bulk-orders": P + "Pickup Requests", "bulk-pickup": P + "Pickup Requests", "bulk-pickup-requests": "Bulk Pickup",
  "ndr-orders": "NDR Management", "weight-discrepancies": "Weight Discrepancies", "pickup-requests": "", "onboard-contacts": P + "Customer Contacts",
  withdrawals: "Franchise Withdrawal", "onboarding-settings": "Bank Details", "cod-remittance": "Remittance", "cod-payout": "COD Payout",
  "customer-list": "Recipient/Customer", warehouse: "Warehouse", "freight-calculator": "Shipping Rate Calculator", "pending-customer": "Client", "approved-customer": "Client",
  "kyc-request": "Client Kyc Request", role: "Role", staff: "Staff Users", "order-report": "Order Report", "user-wise-report": "User Wise Report", "ndr-report": "NDR Report",
  passbook: "Passbook Report", "recharge-history": "Recharge History", "shipping-charge-report": "Shipping Charge Report", "billing-invoice-report": "Billing Invoice",
  "support-tickets": "Ticket", "other-charges-master": "Other Charges Master",
};
