import { Desk } from "./Desk";
export const metadata = {
  title: "Equipo editorial",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className="wrap pt-6">
      <p className="eyebrow mb-3">Guayaquil.app · Equipo</p>
      <h1 className="page-title mb-6">Panel editorial</h1>
      <Desk />
    </div>
  );
}
