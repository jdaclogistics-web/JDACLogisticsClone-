import { slugs } from "@/lib/nav";
import DataPage from "@/components/DataPage";
import Calculator from "@/components/Calculator";
import Orders from "@/components/Orders";
import CreateOrder from "@/components/CreateOrder";
import { HyperAdd, HyperDashboard, HyperDownloads, HyperOrders } from "@/components/Hyperlocal";
import { BankDetails, BulkCreate, BulkRequests, Charges, Contacts, Ndr, PickupRequests, Withdrawals } from "@/components/Screens";

export const dynamicParams = false;
export const generateStaticParams = () => slugs.map((slug) => ({ slug }));
const custom: Record<string, () => React.ReactNode> = {
  "all-orders": Orders, "create-order": CreateOrder, "bulk-orders": BulkCreate, "bulk-pickup": BulkCreate, "bulk-pickup-requests": BulkRequests, "ndr-orders": Ndr,
  "pickup-requests": PickupRequests, "onboard-contacts": Contacts, withdrawals: Withdrawals, "onboarding-settings": BankDetails,
  "freight-calculator": Calculator, "other-charges-master": Charges,
  "hyperlocal-dashboard": HyperDashboard, "hyperlocal-add-order": HyperAdd, "hyperlocal-orders": HyperOrders, "hyperlocal-downloads": HyperDownloads,
};
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, C = custom[slug];
  return C ? <C /> : <DataPage key={slug} slug={slug} />;
}
