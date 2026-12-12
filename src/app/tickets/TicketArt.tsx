const outline =
  "M13 0H166a8 8 0 0 0 16 0h34q13 0 13 13v26a14 14 0 1 0 0 28v26q0 13-13 13h-34a8 8 0 0 0-16 0H13Q0 106 0 93V67a14 14 0 0 0 0-28V13Q0 0 13 0Z";

export function TicketArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 226"
      aria-hidden="true"
      className={className}
      fill="none"
    >
      <g
        stroke="#0b303c"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform="translate(43 28) rotate(15 115 53)">
          <path d={outline} fill="#0b303c" transform="translate(-2 5)" />
          <path d={outline} fill="#ff743e" />
          <path d="M174 14v78" strokeDasharray="4 7" />
          <path
            d="M34 23h64m-64 12h34m124-12v60m10-60v60"
            stroke="#fff5d8"
            strokeWidth="6"
          />
          <circle cx="134" cy="39" r="21" fill="#ffd478" />
          <path d="M18 84h135M20 74h48l14-28 16 28h55" />
        </g>
        <g transform="translate(72 82) rotate(-13 115 53)">
          <path d={outline} fill="#0b303c" transform="translate(-2 6)" />
          <path d={outline} fill="#00877c" />
          <path d="M174 13v80" strokeDasharray="4 6" />
          <path
            d="M194 20v66m8-66v66m6-66v66"
            stroke="#ffecbd"
            strokeWidth="4"
          />
          <path d="M28 22h42m-42 9h23" stroke="#ffecbd" strokeWidth="5" />
          <circle cx="126" cy="45" r="24" fill="#ffcd63" />
          <path d="M24 82q42-43 70-31 36 9 59 31" fill="#0b303c" />
          <path d="M74 55l4-26h12l5 25" fill="#fff1cd" />
          <path
            d="M78 30v-9h12v9m-15-9 9-7 9 7ZM77 40h14l1 6H76Z"
            fill="#ff7442"
            strokeWidth="2"
          />
          <path
            d="M38 79V66l10-7 11 7v13m1 0V58l10-6 11 6v21m26 0V65l9-7 12 8v13"
            fill="#ff844b"
            strokeWidth="2"
          />
          <path
            d="M79 80V67l12-8 16 9v12M128 80V69h12l7 10"
            fill="#ffd771"
            strokeWidth="2"
          />
          <path
            d="M26 82h130m-124 9h41m21 0h39"
            stroke="#fff1cd"
            strokeWidth="4"
          />
        </g>
        <path
          d="M304 38q1 15 15 16-14 0-15 15-1-15-15-15 14-1 15-16ZM43 139q1 19 19 20-18 1-19 20-1-19-19-20 18-1 19-20Z"
          fill="#ffb82e"
          strokeWidth="2.5"
        />
        <path
          d="m41 38-11-8M43 22 39 12m275 140 17 5m-26 10 10 12"
          stroke="#ed5929"
          strokeWidth="5"
        />
      </g>
    </svg>
  );
}
