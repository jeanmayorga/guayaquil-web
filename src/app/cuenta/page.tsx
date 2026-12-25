import { Confirm } from "./Confirm";
export const metadata = {
  title: "Mi cuenta",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ recuperar?: string; codigo?: string }>;
}) {
  const params = await searchParams;
  return (
    <Confirm hasCode={params.codigo === "1"} reset={params.recuperar === "1"} />
  );
}
