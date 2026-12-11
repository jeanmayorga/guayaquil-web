// Letras compartidas del logotipo. La «p» es el reflejo de la «q».
const letterU =
  "M0 18H17V47C17 54 20 58 26 58S36 54 36 47V18H53V72H36V66C33 70 28 73 20 73C8 73 0 65 0 51Z";
const letterA =
  "M40 18H57V72H40V66C36 71 31 73 25 73C11 73 0 62 0 45S11 17 25 17C31 17 36 19 40 24ZM29 32C22 32 17 37 17 45S22 58 29 58S41 53 41 45S36 32 29 32Z";
const letterQ =
  "M40 18H57V91H40V66C36 71 31 73 25 73C11 73 0 62 0 45S11 17 25 17C31 17 36 19 40 24ZM29 32C22 32 17 37 17 45S22 58 29 58S41 53 41 45S36 32 29 32Z";

export function Logo({ mono = false }: { mono?: boolean }) {
  const teal = mono ? "currentColor" : "var(--brand-teal)";
  const coral = mono ? "currentColor" : "var(--brand-coral)";

  return (
    <svg
      className="brand"
      role="img"
      aria-label="Guayaquil.app"
      viewBox="0 0 871 150"
      fill="currentColor"
      fillRule="evenodd"
    >
      <g transform="scale(1.5)">
        <path
          fill={coral}
          d="M39 10Q47 7 56 7L43 1Q39 -1 39 3ZM19 24Q26 16 36 11L18 8Q14 7 15 11ZM9 45Q11 35 17 27L3 31Q-1 32 1.5 35.5Z"
        />
        <path
          fill={teal}
          d="M55 11C74 11 90 21 97 34Q98.5 37 95 38Q83 41 75 34C73 32 70 34 72 37Q74 40 79 43C59 44 63 34 52 34C41 34 33 44 33 55A22 22 0 0 0 55 77Q70 77 75 68C65 69 56 65 50 62Q45 59 48 54C55 41 74 58 94 48Q99 45.5 99 53C99 81 80 99 55 99A44 44 0 0 1 55 11ZM69 19.8a5.2 5.2 0 1 0 0 10.4a5.2 5.2 0 1 0 0 -10.4Z"
        />
      </g>
      <g transform="translate(175 35)">
        <path d="M72 24L54 28C51 20 45 15 37 15C26 15 18 24 18 36S26 57 37 57C46 57 52 52 54 45H37V31H73V36C73 58 59 73 37 73C16 73 0 57 0 36S16 -1 37 -1C55 -1 67 8 72 24Z" />
        <path transform="translate(79)" d={letterU} />
        <path transform="translate(137)" d={letterA} />
        <path
          transform="translate(199)"
          d="M0 18H18C18 36 23 48 29 54L38 18H56L40 71C35 88 27 93 13 93Q6 93 1 91L5 77Q18 81 22 72C10 63 0 42 0 18Z"
        />
        <path transform="translate(257)" d={letterA} />
        <path transform="translate(318)" d={letterQ} />
        <path transform="translate(382)" d={letterU} />
        <path d="M442 18H459V72H442ZM466 -2H483V72H466Z" />
        <circle cx="450.5" cy="2" r="9.75" />
        <circle cx="499" cy="63" r="10" fill={coral} />
        <g fill={teal}>
          <path transform="translate(513)" d={letterA} />
          <path transform="translate(633) scale(-1 1)" d={letterQ} />
          <path transform="translate(696) scale(-1 1)" d={letterQ} />
        </g>
      </g>
    </svg>
  );
}
