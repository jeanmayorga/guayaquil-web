const photos = [
  ["malecon", "La perla.jpg", "Paulakindsvater", "by-sa/4.0"],
  [
    "iguanas",
    "Iguana en el pasto del Parque Seminario.jpg",
    "Padaguan",
    "by-sa/3.0",
  ],
  ["calle-panama", "Calle Panama Guayaquil.jpg", "SantosJD", "by-sa/4.0"],
  [
    "parque-historico",
    "Parque Histórico Guayaquil - Banco Territorial.JPG",
    "Freddy eduardo",
    "by-sa/3.0",
  ],
  ["salado", "Velas del Malecón del Salado.jpg", "Freddy eduardo", "by-sa/4.0"],
  ["santay", "Casas Santay.jpg", "Spring Travel", "by-sa/4.0"],
  [
    "cementerio",
    "Entrada Cementerio General de Guayaquil.jpg",
    "Natalia Cartolini",
    "by-sa/4.0",
  ],
  [
    "orquidea",
    "Cattleya maxima 'Roy' Lindl., Gen. Sp. Orchid. Pl. 116 (1833) (27254233638).jpg",
    "snotch",
    "by/2.0",
  ],
  [
    "cerro-blanco",
    "2022-05-15 Kapokbaum 03.jpg",
    "Bärbel Miemietz",
    "by-sa/4.0",
  ],
  ["cangrejada", "Cangrejada.jpg", "Aaronmormot", "by-sa/4.0"],
  ["ceviche", "CEVICHE DE CAMARÓN ECUATORIANO.jpg", "THEJORNAL", "by-sa/4.0"],
];

export function PhotoCredits({ image }: { image?: string }) {
  const credits = photos.filter(([key]) =>
    image ? image === "/guia/" + key + ".jpg" : key !== "ceviche",
  );
  if (!credits.length) return null;
  return (
    <details className="mt-8 text-sm text-muted-foreground">
      <summary className="w-fit py-2 font-semibold">
        Créditos fotográficos
      </summary>
      <p>
        Fotografías de Wikimedia Commons con recorte adaptable. Cada imagen
        conserva su licencia.
      </p>
      <ul className="mt-2 space-y-1">
        {credits.map(([key, title, author, license]) => (
          <li key={key}>
            <a
              className="underline"
              href={
                "https://commons.wikimedia.org/wiki/File:" +
                encodeURIComponent(title.replaceAll(" ", "_"))
              }
            >
              {title.replace(/\.jpg$/i, "")}
            </a>
            {" · "}
            {author}
            {" · "}
            <a
              className="underline"
              href={"https://creativecommons.org/licenses/" + license + "/"}
            >
              CC {license.replace("/", " ").toUpperCase()}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
