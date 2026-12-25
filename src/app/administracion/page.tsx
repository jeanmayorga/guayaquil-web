import { Suspense } from "react";
import { Desk } from "./Desk";
export const metadata = {
  title: "Administración",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className="wrap google-auto-adsense-exclude pt-5 sm:pt-8">
      <Suspense fallback={<p role="status">Abriendo administración…</p>}>
        <Desk />
      </Suspense>
    </div>
  );
}
