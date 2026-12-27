export type NavGroup = { title: string; icon: string; items: [slug: string, label: string][] };
export const nav: NavGroup[] = [
  { title: "Shipment Booking", icon: "box", items: [["create-order", "Add Order"], ["all-orders", "All Orders"], ["bulk-pickup", "Bulk Pickup Request"], ["ndr-orders", "NDR Orders"], ["weight-discrepancies", "Weight Discrepancies"]] },
  { title: "Franchise", icon: "store", items: [["pickup-requests", "Pickup Requests"], ["onboard-contacts", "Onboard / Contacts"], ["withdrawals", "Remittance / Withdrawals"], ["onboarding-settings", "Onboarding Settings"]] },
  { title: "Billing", icon: "bill", items: [["billing-invoice-report", "Billing Invoices"], ["shipping-charge-report", "Shipping Charges"], ["passbook", "Passbook"], ["recharge-history", "Recharge History"]] },
  { title: "COD Management", icon: "cash", items: [["cod-remittance", "COD Remittance"]] },
  { title: "Customer/Seller", icon: "users", items: [["customer-list", "Customer List"], ["warehouse", "Warehouse"], ["pending-customer", "Pending Customer"], ["approved-customer", "Approved Customer"], ["kyc-request", "KYC Request"]] },
  { title: "Staff Management", icon: "badge", items: [["staff", "Staff"], ["role", "Roles"]] },
  { title: "Analytics & Support", icon: "chart", items: [["order-report", "Order Report"], ["user-wise-report", "User Wise Report"], ["ndr-report", "NDR Report"], ["support-tickets", "Support Tickets"], ["other-charges-master", "Other Charges Master"]] },
];
// Screens that are not in the sidebar, and the sidebar item each one belongs under.
export const parents: Record<string, string> = { "freight-calculator": "create-order", "bulk-orders": "bulk-pickup", "bulk-pickup-requests": "bulk-pickup", "cod-payout": "cod-remittance" };
export const slugs = [...nav.flatMap((g) => g.items.map((i) => i[0])), ...Object.keys(parents)];

// Text shown in the top bar for each screen.
const P = "JDAC Logistics · Seller Panel · ";
export const titles: Record<string, string> = {
  "": "Dashboard", "all-orders": "Order", "create-order": "New Booking", "bulk-orders": "Bulk Pickup", "bulk-pickup": "Bulk Pickup", "bulk-pickup-requests": "Bulk Pickup Requests",
  "ndr-orders": "NDR Management", "weight-discrepancies": "Weight Discrepancies", "pickup-requests": "", "onboard-contacts": P + "Customer Contacts",
  withdrawals: "Franchise Withdrawal", "onboarding-settings": "Bank Details", "cod-remittance": "COD Remittance", "cod-payout": "COD Remittance",
  "customer-list": "My Customers", warehouse: "Warehouse", "freight-calculator": "Shipping Rate Calculator", "pending-customer": "Client", "approved-customer": "Client",
  "kyc-request": "Client Kyc Request", role: "Staff and Roles", staff: "Staff and Roles", "order-report": "Order Report", "user-wise-report": "User Wise Report", "ndr-report": "NDR Report",
  passbook: "Passbook Report", "recharge-history": "Recharge History", "shipping-charge-report": "Shipping Charge Report", "billing-invoice-report": "Billing Invoice",
  "support-tickets": "Ticket", "other-charges-master": "Other Charges Master",
};
