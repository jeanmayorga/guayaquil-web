import { Guest } from "./Guest";
export const metadata = {
  title: "Tienes una invitación",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Invitation() {
  return <Guest />;
}
