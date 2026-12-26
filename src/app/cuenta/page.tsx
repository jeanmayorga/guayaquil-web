import { Profile } from "./Profile";
import { Confirm } from "./Confirm";
export const metadata = {
  title: "Mi cuenta",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    recuperar?: string;
    codigo?: string;
    confirmar?: string;
    volver?: string;
  }>;
}) {
  const params = await searchParams;
  // Los enlaces de confirmación anteriores incluían solo el destino de regreso.
  if (
    params.recuperar !== "1" &&
    params.codigo !== "1" &&
    params.confirmar !== "1" &&
    !params.volver
  )
    return <Profile />;
  return (
    <Confirm hasCode={params.codigo === "1"} reset={params.recuperar === "1"} />
  );
}
