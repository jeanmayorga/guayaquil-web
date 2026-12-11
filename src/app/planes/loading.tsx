import { EventItemSkeleton } from "../events/components/EventItemSkeleton";
export default function Loading() {
  return (
    <div className="wrap py-10">
      <div className="mb-8 h-11 w-2/3 rounded-full bg-muted" />
      <div className="tile-grid">
        {[1, 2, 3, 4].map((key) => (
          <EventItemSkeleton key={key} />
        ))}
      </div>
    </div>
  );
}
