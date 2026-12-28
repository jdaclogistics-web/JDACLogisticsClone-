import { ReactNode } from "react";
import Dashboard from "@/components/Dashboard";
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
import Settings from "@/components/Settings";
import Track from "@/components/Track";
import KycForm from "@/components/KycForm";
import Shell from "@/components/Shell";
import { StoreProvider } from "@/components/Store";

// Which screen each address opens. The addresses themselves are allowed in routes/web.php and config/panel.php.
const custom: Record<string, () => ReactNode> = {
  "": Dashboard, track: Track, kyc: KycForm,
  "create-order": QuickBook, "freight-calculator": QuickBook, "all-orders": Orders, "bulk-orders": BulkBook, "bulk-pickup": BulkBook, "bulk-pickup-requests": BulkBook, "ndr-orders": NdrDesk, "weight-discrepancies": WeightDesk,
  "pickup-requests": Pickups, "onboard-contacts": Onboard, withdrawals: Earnings, "onboarding-settings": BankSettings,
  "billing-invoice-report": BillInvoices, "shipping-charge-report": BillCharges, passbook: BillPassbook, "recharge-history": BillRecharges,
  "cod-remittance": CodDesk, "cod-payout": CodDesk, "customer-list": Customers, warehouse: Warehouses, "pending-customer": KycPending, "approved-customer": KycApproved, "kyc-request": KycAll,
  staff: Staff, role: Roles, "order-report": Reports, "user-wise-report": Reports, "ndr-report": Reports, "support-tickets": Tickets, "other-charges-master": ChargeList, settings: Settings,
};

export default function Screen({ slug }: { slug: string }) {
  const C = custom[slug];
  return C ? <C /> : <DataPage key={slug} slug={slug} />;
}
// The menu, header and wallet stay in place while moving between screens.
Screen.layout = (page: ReactNode) => <StoreProvider><Shell>{page}</Shell></StoreProvider>;
