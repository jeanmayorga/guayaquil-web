import { useEffect, useState, useId } from "react";
import { MapPin, Music2, Pause } from "lucide-react";
import {
  templates,
  formatDate,
  type Design,
  type Theme,
} from "@/lib/shop/model";
import css from "./design.module.css";

const angles = Array.from({ length: 8 }, (_, i) => i * 45);
function Flower({
  x,
  y,
  r,
  fill,
  center,
}: {
  x: number;
  y: number;
  r: number;
  fill: string;
  center: string;
}) {
  return (
    <g
      transform={"translate(" + x + " " + y + ") scale(" + r + ")"}
      fill={fill}
    >
      {angles.map((a) => (
        <ellipse
          key={a}
          rx="5.2"
          ry="9"
          cy="-8.5"
          transform={"rotate(" + a + ")"}
        />
      ))}
      <circle r="5" fill={center} />
    </g>
  );
}
function Twinkle({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <path
      fill="currentColor"
      transform={"translate(" + x + " " + y + ") scale(" + r + ")"}
      d="M0-12 Q1-1 10 0 Q1 1 0 12 Q-1 1-10 0 Q-1-1 0-12"
    />
  );
}
export function Motif({ theme }: { theme: Theme }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      className={css.art}
      aria-hidden="true"
      viewBox="0 0 320 125"
      fill="none"
    >
      {theme === "garden" ? (
        <>
          {[1, -1].map((dir) => (
            <g key={dir} transform={"translate(160 0) scale(" + dir + " 1)"}>
              <path
                d="M-4 111 Q36 97 58 53 T131 21 M9 110 Q63 83 113 93 M24 88 Q8 56 28 13"
                stroke="#3d714f"
                strokeWidth="2"
              />
              {[
                [19, 104, 8],
                [44, 90, -52],
                [66, 85, 22],
                [82, 90, -26],
                [60, 49, -64],
                [87, 32, -25],
                [23, 64, -113],
                [81, 33, 18],
              ].map(([x, y, a]) => (
                <path
                  key={x}
                  transform={"translate(" + x + " " + y + ") rotate(" + a + ")"}
                  d="M0 0 Q16-17 38-7 Q20 8 0 0"
                  fill={a % 2 ? "#608857" : "#356e51"}
                />
              ))}
              <Flower x={57} y={65} r={1.34} fill="#ff997e" center="#a03221" />
              <Flower x={113} y={89} r={0.67} fill="#ecb037" center="#823817" />
              <Flower x={28} y={24} r={0.81} fill="#ffa79c" center="#c64d24" />
            </g>
          ))}
          <Flower x={160} y={72} r={2} fill="#d94e35" center="#ffc965" />
        </>
      ) : theme === "disco" ? (
        <>
          <defs>
            <clipPath id={uid}>
              <circle cx="160" cy="65" r="53" />
            </clipPath>
          </defs>
          <g clipPath={"url(#" + uid + ")"} transform="rotate(-17 160 65)">
            {Array.from({ length: 100 }, (_, i) => (
              <rect
                x={105 + (i % 10) * 11}
                y={10 + Math.floor(i / 10) * 11}
                width="10"
                height="10"
                key={i}
                fill={
                  [
                    "#ff68bd",
                    "#b28cf5",
                    "#feecd1",
                    "#7435d8",
                    "#ea4b91",
                    "#ffd9f2",
                  ][(i * 17 + Math.floor(i / 10) ** 2 + (i % 7)) % 6]
                }
              />
            ))}
            <path
              d="M119 70Q125 26 165 17"
              stroke="white"
              opacity=".4"
              strokeWidth="13"
              strokeLinecap="round"
            />
          </g>
          <circle
            cx="160"
            cy="65"
            r="53"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M160 0v11M41 103q-9-30 17-42t-6-40M255 12q-22 9-8 32t27 46"
            stroke="#f23e87"
            strokeWidth="4"
          />
          <Twinkle x={130} y={45} r={2} />
          <Twinkle x={234} y={82} r={1.7} />
          <Twinkle x={82} y={39} r={1.4} />
        </>
      ) : theme === "star" ? (
        <>
          <path
            d="M190 89a46 46 0 0 1-40-78 49 49 0 1 0 40 78"
            fill="#ffba48"
          />
          <path d="M63 105q-4-26 25-23 13-46 48-6 31-5 33 29Z" fill="#fffdf5" />
          <path
            d="M153 113q-7-33 28-27 37-62 67-6 42-6 35 33Z"
            fill="#b1d5ef"
          />
          <g color="#e48137">
            <Twinkle x={199} y={27} r={1.5} />
            <Twinkle x={60} y={43} r={1.2} />
            <Twinkle x={248} y={52} r={0.7} />
          </g>
        </>
      ) : theme === "night" ? (
        <>
          {Array.from({ length: 17 }, (_, i) => (
            <path
              key={i}
              d="M160 113 137 33 160 9 183 33Z"
              transform={"rotate(" + (i - 8) * 11 + " 160 113)"}
              stroke="#e8bd6c"
              opacity=".72"
            />
          ))}
          <circle cx="160" cy="70" r="25" fill="#151b36" stroke="#e8bd6c" />
          <Twinkle x={160} y={70} r={1.5} />
        </>
      ) : (
        <>
          {[0, 1, 2].map((n) => (
            <g
              key={n}
              transform={
                "translate(" +
                (87 + 73 * n) +
                " " +
                (n === 1 ? 78 : 55) +
                ") rotate(" +
                (n * 30 - 24) +
                ")"
              }
            >
              <path d="M0-31 Q8-61 45-46 Q31-17 0-31" fill="#286536" />
              <circle r="39" fill={n === 1 ? "#e63e1b" : "#ff8915"} />
              <circle r="32" stroke="#fff7cf" strokeWidth="4" />
              {angles.map((a) => (
                <path
                  key={a}
                  transform={"rotate(" + a + ")"}
                  d="M0 0 V-32"
                  stroke="#fff7cf"
                  strokeWidth="3"
                />
              ))}
            </g>
          ))}
          <Flower x={50} y={90} r={1} fill="#fffdf4" center="#f2662c" />
          <Flower x={272} y={89} r={0.9} fill="#fffdf4" center="#f2662c" />
        </>
      )}
    </svg>
  );
}
function Music({ track }: { track: string }) {
  const [playing, set] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement>();
  useEffect(() => {
    const a = new Audio(
      track.startsWith("data:") ? track : "/invitaciones/" + track + ".mp3",
    );
    a.loop = true;
    a.onplaying = () => set(true);
    a.onpause = () => set(false);
    setAudio(a);
    return () => {
      a.onplaying = null;
      a.onpause = null;
      a.pause();
    };
  }, [track]);
  const [err, warn] = useState(false);
  return (
    <button
      className={css.circle}
      type="button"
      onClick={() =>
        playing ? audio?.pause() : audio?.play().catch(() => warn(true))
      }
    >
      {playing ? <Pause size={16} /> : <Music2 size={16} />}
      {err
        ? "Audio no disponible"
        : playing
          ? "Pausar música"
          : "Escuchar música"}
    </button>
  );
}
function Countdown({ date }: { date: string }) {
  const [now, tick] = useState(0);
  useEffect(() => {
    tick(Date.now());
    const t = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const minutes = Math.ceil((Date.parse(date + ":00-05:00") - now) / 60000);
  if (!now || !Number.isFinite(minutes) || minutes <= 0) return null;
  return (
    <p className={css.count}>
      Faltan {Math.floor(minutes / 1440)} d ·{" "}
      {Math.floor((minutes % 1440) / 60)} h · {minutes % 60} min
    </p>
  );
}
export function Card({ d, preview = false }: { d: Design; preview?: boolean }) {
  const demo = templates[d.theme];
  return (
    <div className={css.card + " " + css[d.theme]}>
      <Motif theme={d.theme} />
      {d.photo && (
        <div
          className={css.portrait}
          role="img"
          aria-label="Foto de la invitación"
          style={{ backgroundImage: "url(" + d.photo + ")" }}
        />
      )}
      <p className={css.occasion}>{d.occasion || demo[1]}</p>
      <h2>{d.title || demo[2]}</h2>
      <p className={css.note}>{d.note}</p>
      <div className={css.rule}>✦</div>
      <p className={css.date}>
        {d.date ? formatDate(d.date) : "Elige la fecha y hora"}
      </p>
      <p className={css.place}>{d.place || "Guayaquil, Ecuador"}</p>
      {d.date && <Countdown date={d.date} />}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {d.place && (
          <a
            className={css.circle}
            rel="noreferrer"
            target="_blank"
            href={
              "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(d.place)
            }
          >
            <MapPin size={16} />
            Ver mapa
          </a>
        )}
        {d.music && <Music track={d.music} />}
      </div>
      {preview && <p className={css.watermark}>Guayaquil.app · Muestra</p>}
    </div>
  );
}
