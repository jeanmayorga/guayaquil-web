export function Logo({ mono = false }: { mono?: boolean }) {
  return (
    <span className="brand" aria-label="Guayaquil.app">
      <svg aria-hidden="true" viewBox="0 0 52 48" fill="none">
        <path
          fill={mono ? "currentColor" : "#f75f30"}
          d="M9 26a17 17 0 1 1 34 0c-8 3-13-5-22-3-4 1-8 4-12 3Z"
        />
        <path
          stroke={mono ? "currentColor" : "#f75f30"}
          strokeWidth="3.4"
          strokeLinecap="round"
          d="M26 2v2M12 5l1.5 2M3 15l2.5 1M40 5l-1.5 2M49 15l-2.5 1"
        />
        <path
          stroke={mono ? "currentColor" : "#009d95"}
          strokeWidth="5"
          strokeLinecap="round"
          d="M3 32c8 0 10-6 19-4 9 1 14 10 27 2M7 41c8 0 10-6 18-3s12 6 20 2"
        />
      </svg>
      <span>
        Guayaquil<span className={mono ? "" : "accent"}>.app</span>
      </span>
    </span>
  );
}
