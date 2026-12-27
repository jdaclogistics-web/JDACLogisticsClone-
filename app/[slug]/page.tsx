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
import { BankDetails, BulkRequests, Charges, Contacts, Ndr, Withdrawals } from "@/components/Screens";

export const dynamicParams = false;
export const generateStaticParams = () => slugs.map((slug) => ({ slug }));
const custom: Record<string, () => React.ReactNode> = {
  "all-orders": Orders, "customer-list": Customers, "order-report": Reports, "user-wise-report": Reports, "ndr-report": Reports, "cod-remittance": CodDesk, "cod-payout": CodDesk, staff: Staff, role: Roles, "create-order": QuickBook, "bulk-orders": BulkBook, "bulk-pickup": BulkBook, "bulk-pickup-requests": BulkRequests, "ndr-orders": Ndr,
  "pickup-requests": Pickups, warehouse: Warehouses, "onboard-contacts": Contacts, withdrawals: Withdrawals, "onboarding-settings": BankDetails,
  "freight-calculator": QuickBook, "other-charges-master": Charges,
};
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, C = custom[slug];
  return C ? <C /> : <DataPage key={slug} slug={slug} />;
}
