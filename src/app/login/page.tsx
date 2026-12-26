import { Suspense } from "react";
import { Login } from "./Login";

export default function Page() {
  return (
    <div className="wrap google-auto-adsense-exclude pt-4 md:pt-8">
      <Suspense fallback={<p role="status">Abriendo el acceso…</p>}>
        <Login />
      </Suspense>
    </div>
  );
}

export const metadata = {
  title: "Iniciar sesión",
  description:
    "Accede a tu cuenta de Guayaquil.app para ver tus planes, eventos y compras.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};
