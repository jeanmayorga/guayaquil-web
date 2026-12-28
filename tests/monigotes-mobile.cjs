const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      geolocation: { latitude: -2.194081, longitude: -79.912821 },
      permissions: ["geolocation"],
    });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const base =
      (process.env.TEST_ORIGIN || "http://127.0.0.1:3000") +
      "/planes/ruta-monigotes-gigantes-2026";
    await p.goto(base, { waitUntil: "domcontentloaded", timeout: 45000 });
    const root = p.locator('section[aria-label="Explora la ruta"]');
    const click = async (name) =>
      root.getByRole("button", { name, exact: true }).first().click();
    async function checkLayout() {
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        )
      )
        throw Error("Desbordamiento horizontal");
    }
    await root.waitFor();
    await checkLayout();
    await click("Empezar recorrido");
    await root.getByText("Ya visité esta parada", { exact: false }).waitFor();
    await checkLayout();
    await click("✓ Ya visité esta parada");
    await click("Siguiente");
    await root
      .getByText("Avatar, Ghost Rider y WALL·E", { exact: true })
      .first()
      .waitFor();
    await click("Cerca de mí");
    await root.getByText("Apagar ubicación").waitFor();
    await checkLayout();
    await click("Apagar ubicación");
    await click("Paradas");
    await root.getByRole("searchbox").fill("koopa");
    await root.getByText("Castillo Koopa", { exact: true }).first().click();
    await click("Más");
    await checkLayout();
    await click("Cambiar ruta");
    await root.getByRole("button", { name: /Corta · 6/ }).click();
    await click("Empezar recorrido");
    for (let i = 0; i < 6; i++) {
      await click("✓ Ya visité esta parada");
      if (i < 5) await click("Siguiente");
    }
    await p.getByPlaceholder("Tu nombre").fill("Guayaquil");
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      click("Descargar historia para Instagram"),
    ]);
    if (dl.suggestedFilename() !== "mi-recorrido.png" || (await dl.failure()))
      throw Error("Descarga fallida");
    await p.reload({ waitUntil: "domcontentloaded" });
    await root.getByText("6 visitadas", { exact: false }).waitFor();
    await click("Fotos");
    await root
      .getByText("Toy Story · en el taller", { exact: true })
      .first()
      .waitFor();
    if (errors.length) throw Error(errors.join(" "));
    await checkLayout();
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
