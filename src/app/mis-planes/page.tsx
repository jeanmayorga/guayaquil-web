import { catalog } from "@/lib/city/data";
import { itemKey, followKeys } from "@/lib/city/social";
import { Container } from "@/components/container";
import { upcomingCards } from "../events/listing";
import { Plans } from "./Plans";
export const metadata = {
  title: "Mis planes",
  alternates: { canonical: "/mis-planes" },
  openGraph: { url: "/mis-planes", images: ["/portada.jpg"] },
  robots: { index: false, follow: true },
};
export const revalidate = 300;
export default async function Page() {
  const [events, { ideas }] = await Promise.all([upcomingCards(), catalog()]);
  const related: Record<string, string[]> = {};
  const extras = [];
  for (const i of ideas) {
    if (i.id.startsWith("evento-")) {
      const k = itemKey(i);
      related[k] = followKeys(i);
      related["id:" + k] ??= [i.id, i.start!];
    } else
      extras.push({
        id: i.id,
        follow: i.kind ? followKeys(i)[0] : undefined,
        name: i.name + (i.start ? " · " + i.start.slice(11, 16) : ""),
        href: i.href,
      });
  }
  return (
    <Container>
      <p className="eyebrow mb-3">Tu agenda personal</p>
      <h1 className="page-title">Mis planes</h1>
      <p className="mt-3 text-muted-foreground">
        Tus favoritos se guardan en este navegador, sin crear una cuenta.
      </p>
      <Plans events={events} related={related} extras={extras} />
    </Container>
  );
}
