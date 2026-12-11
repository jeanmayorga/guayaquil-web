export function EventItemSkeleton() {
  return (
    <div role="status" className="animate-pulse space-y-3">
      <span className="sr-only">Cargando evento</span>
      <div className="tile-art" />
      {[65, 90, 50].map((width) => (
        <div
          className="h-4 rounded-full bg-muted"
          style={{ width: width + "%" }}
          key={width}
        />
      ))}
    </div>
  );
}
