import { catalog } from "@/lib/city/data";
import { CityNav } from "../descubrir/CityNav";
import { Planner } from "./Planner";
export const metadata = {
  title: "Arma tu plan en Guayaquil",
  robots: { index: false, follow: true },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ idea?: string; lista?: string }>;
}) {
  const [{ ideas, now }, p] = await Promise.all([catalog(), searchParams]);
  return (
    <div className="wrap pt-6">
      <CityNav current="armar-plan" />
      <Planner
        key={JSON.stringify([p.idea, p.lista])}
        ideas={ideas}
        now={now}
        initial={typeof p.idea === "string" ? p.idea : ""}
        list={typeof p.lista === "string" ? p.lista : ""}
      />
    </div>
  );
}
