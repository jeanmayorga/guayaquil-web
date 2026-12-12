import { Inbox } from "./Inbox";

export const metadata = {
  title: "Revisión de tickets",
  robots: { index: false, follow: false },
};

export default function ReviewPage() {
  return (
    <div className="wrap google-auto-adsense-exclude pt-6">
      <Inbox />
    </div>
  );
}
