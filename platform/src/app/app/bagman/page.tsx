import { BagmanView } from "@/components/bagman/bagman-view";
import { getBagmanPageData } from "@/lib/bagman/server";

export default async function BagmanPage() {
  const data = await getBagmanPageData();
  return (
    <BagmanView ledger={data.ledger} fx={data.fx} savedCurrency={data.savedCurrency} />
  );
}