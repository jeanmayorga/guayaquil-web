import { cookies } from "next/headers";
import { Portal } from "./Portal";

export const metadata = {
  title: "Publicar mi evento",
  description: "Crea y administra tus eventos en la agenda de Guayaquil.",
  alternates: { canonical: "/publicar" },
  robots: { index: false, follow: true },
};

export default async function Page() {
  const jar = await cookies();
  const hasSession = jar
    .getAll()
    .some(({ name }) => /^gye-organizador(\.\d+)?$/.test(name));
  return (
    <div className="wrap google-auto-adsense-exclude pt-4 md:pt-8">
      <Portal hasSession={hasSession} />
    </div>
  );
}
