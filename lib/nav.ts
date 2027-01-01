export type NavGroup = { title: string; icon: string; items: [slug: string, label: string][] };
export const nav: NavGroup[] = [
  { title: "Shipment Booking", icon: "box", items: [["create-order", "Add Order"], ["all-orders", "All Orders"], ["bulk-pickup", "Bulk Pickup Request"], ["ndr-orders", "NDR Orders"], ["weight-discrepancies", "Weight Discrepancies"]] },
  { title: "Franchise", icon: "store", items: [["pickup-requests", "Pickups"], ["onboard-contacts", "Onboard Customers"], ["withdrawals", "Earnings & Withdrawals"], ["onboarding-settings", "Bank Details"], ["settings", "Settings"]] },
  { title: "Billing", icon: "bill", items: [["billing-invoice-report", "Billing Invoices"], ["shipping-charge-report", "Shipping Charges"], ["passbook", "Passbook"], ["recharge-history", "Recharge History"]] },
  { title: "COD Management", icon: "cash", items: [["cod-remittance", "COD Remittance"]] },
  { title: "Customer/Seller", icon: "users", items: [["customer-list", "Customer List"], ["warehouse", "Warehouses"], ["products", "Products"], ["kyc-request", "Customer KYC"]] },
  { title: "Staff Management", icon: "badge", items: [["staff", "Staff"], ["role", "Roles"]] },
  { title: "Reports & Support", icon: "chart", items: [["order-report", "Reports"], ["support-tickets", "Support Tickets"], ["other-charges-master", "Other Charges"]] },
];
// Screens that are not in the sidebar, and the sidebar item each one belongs under.
export const parents: Record<string, string> = { "freight-calculator": "create-order", "bulk-orders": "bulk-pickup", "bulk-pickup-requests": "bulk-pickup", "cod-payout": "cod-remittance", "user-wise-report": "order-report", "ndr-report": "order-report", "pending-customer": "kyc-request", "approved-customer": "kyc-request" };
export const slugs = [...nav.flatMap((g) => g.items.map((i) => i[0])), ...Object.keys(parents)];

// Text shown in the top bar for each screen.
const P = "JDAC Logistics · Seller Panel · ";
export const titles: Record<string, string> = {
  "": "Dashboard", "all-orders": "All Orders", "create-order": "New Booking", "bulk-orders": "Bulk Pickup", "bulk-pickup": "Bulk Pickup", "bulk-pickup-requests": "Bulk Pickup Requests",
  "ndr-orders": "NDR", "weight-discrepancies": "Weight Discrepancies", "pickup-requests": "Pickups", "onboard-contacts": "Onboard Customers",
  withdrawals: "Earnings", "onboarding-settings": "Bank Details", "cod-remittance": "COD Remittance", "cod-payout": "COD Remittance",
  "customer-list": "My Customers", warehouse: "Warehouses", products: "Products", "freight-calculator": "Shipping Rate Calculator", "pending-customer": "Customer KYC", "approved-customer": "Customer KYC",
  "kyc-request": "Customer KYC", role: "Staff and Roles", staff: "Staff and Roles", "order-report": "Reports", "user-wise-report": "Reports", "ndr-report": "Reports",
  passbook: "Billing", "recharge-history": "Billing", "shipping-charge-report": "Billing", "billing-invoice-report": "Billing",
  "support-tickets": "Support", "other-charges-master": "Other Charges", settings: "Settings",
};
