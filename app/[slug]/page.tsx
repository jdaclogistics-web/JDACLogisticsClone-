import { slugs } from "@/lib/nav";
import DataPage from "@/components/DataPage";
import Orders from "@/components/Orders";
import Customers from "@/components/Customers";
import BulkBook from "@/components/BulkBook";
import CodDesk from "@/components/CodDesk";
import Reports from "@/components/Reports";
import Staff, { Roles } from "@/components/Team";
import Pickups from "@/components/Pickups";
import Warehouses from "@/components/Warehouses";
import QuickBook from "@/components/QuickBook";
import { NdrDesk, WeightDesk } from "@/components/Issues";
import { BillCharges, BillInvoices, BillPassbook, BillRecharges } from "@/components/Billing";
import { BankSettings, Earnings, Onboard } from "@/components/FranchiseDesk";
import { KycAll, KycApproved, KycPending } from "@/components/KycDesk";
import { ChargeList, Tickets } from "@/components/Support";
import Products from "@/components/Products";
import Settings from "@/components/Settings";

export const dynamicParams = false;
export const generateStaticParams = () => slugs.map((slug) => ({ slug }));
const custom: Record<string, () => React.ReactNode> = {
  "create-order": QuickBook, "freight-calculator": QuickBook, "all-orders": Orders, "bulk-orders": BulkBook, "bulk-pickup": BulkBook, "bulk-pickup-requests": BulkBook, "ndr-orders": NdrDesk, "weight-discrepancies": WeightDesk,
  "pickup-requests": Pickups, "onboard-contacts": Onboard, withdrawals: Earnings, "onboarding-settings": BankSettings,
  "billing-invoice-report": BillInvoices, "shipping-charge-report": BillCharges, passbook: BillPassbook, "recharge-history": BillRecharges,
  "cod-remittance": CodDesk, "cod-payout": CodDesk, "customer-list": Customers, warehouse: Warehouses, products: Products, "pending-customer": KycPending, "approved-customer": KycApproved, "kyc-request": KycAll,
  staff: Staff, role: Roles, "order-report": Reports, "user-wise-report": Reports, "ndr-report": Reports, "support-tickets": Tickets, "other-charges-master": ChargeList, settings: Settings,
};
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, C = custom[slug];
  return C ? <C /> : <DataPage key={slug} slug={slug} />;
}
