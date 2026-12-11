import { Container } from "@/components/container";
import { upcoming, cardData } from "../events/actions";
import { Plans } from "./Plans";
export const metadata = {
  title: "Mis planes",
  alternates: { canonical: "/mis-planes" },
  openGraph: { url: "/mis-planes", images: ["/portada.jpg"] },
  robots: { index: false, follow: true },
};
export const revalidate = 300;
export default async function Page() {
  const events = (await upcoming()).map(cardData);
  return (
    <Container>
      <p className="eyebrow mb-3">Tu agenda personal</p>
      <h1 className="page-title">Mis planes</h1>
      <p className="mt-3 text-muted-foreground">
        Tus favoritos se guardan en este navegador, sin crear una cuenta.
      </p>
      <Plans events={events} />
    </Container>
  );
}
