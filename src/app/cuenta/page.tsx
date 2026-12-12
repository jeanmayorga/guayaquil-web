import { Confirm } from "./Confirm";
export const metadata = {
  title: "Mi cuenta",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ recuperar?: string }>;
}) {
  return <Confirm reset={(await searchParams).recuperar === "1"} />;
}
