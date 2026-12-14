import Link from "next/link";
import { notFound } from "next/navigation";
import { slugs, type Service, servicePath } from "@/lib/shop/services";
import { money, products } from "@/lib/shop/model";
import { weeklyCatalog } from "@/lib/weekly/catalog";
import { details } from "../catalog";
import { Poster } from "../Poster";
import { Manager } from "../Manager";
type Props = { params: Promise<{ tipo: string }> };
function find(s: string) {
  const sku = (Object.keys(slugs) as Service[]).find((k) => slugs[k] === s);
  if (!sku) notFound();
  return sku;
}
export const revalidate = 300;
export async function generateMetadata({ params }: Props) {
  const sku = find((await params).tipo);
  return {
    title: products[sku].name,
    description: details[sku][0],
    alternates: { canonical: servicePath(sku) },
  };
}
export default async function Studio({ params }: Props) {
  const sku = find((await params).tipo);
  const p = products[sku],
    [intro, , bg, color] = details[sku];
  return (
    <div className="wrap pb-16 pt-6 google-auto-adsense-exclude">
      <div className="flex flex-wrap justify-between gap-4 text-sm">
        <Link href="/servicios" className="link-more">
          ← Servicios
        </Link>
        <Link href="/espacios#pedidos" className="link-more">
          Mis compras y descargas ↗
        </Link>
      </div>
      <div className="mb-6 mt-5 flex flex-wrap items-center gap-4">
        <h1 className="page-title">{p.name}</h1>
        <b
          style={{ background: bg, color }}
          className="rounded-full px-4 py-2 text-lg"
        >
          {money(p.cents)}
          {sku !== "poster" ? " / mes" : ""}
        </b>
      </div>
      <p className="mb-7 max-w-3xl text-lg">
        {intro}{" "}
        {sku !== "poster" && "Renovación manual, sin débito automático."}
      </p>
      {sku === "poster" ? (
        <Poster catalog={await weeklyCatalog()} />
      ) : (
        <Manager key={sku} sku={sku} />
      )}
    </div>
  );
}
