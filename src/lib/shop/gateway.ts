import { revalidateTag } from "next/cache";
import { writer } from "@/scripts/writer";
import { config, verify } from "../weekly/payphone";
import { products, shopPattern, isInvitation, type Product } from "./model";

export async function settle(reference: string, id?: number) {
  const c = config();
  if (!c || !shopPattern.test(reference)) return "pending";
  const found = await writer.rpc("shop_gateway", {
    input: { action: "find", reference },
  });
  const order = found.data as {
    status: string;
    product: Product;
    cents: number;
  } | null;
  if (
    !order ||
    !Object.hasOwn(products, order.product) ||
    order.cents !== products[order.product].cents
  )
    return "pending";
  if (order.status !== "pending") return order.status;
  const input = await verify(c, reference, id, order.product);
  if (!input) return "pending";
  const { error, data } = await writer.rpc("shop_gateway", { input });
  if (error) return "pending";
  if (data.status === "paid" && !isInvitation(order.product))
    revalidateTag("ciudad", { expire: 0 });
  return data.status as string;
}
