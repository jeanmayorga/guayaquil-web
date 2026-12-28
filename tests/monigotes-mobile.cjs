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
    const map = root.getByRole("region", { name: "Mapa de los monigotes" });
    await map.waitFor();
    const box = await map.boundingBox();
    if (!box || box.y + box.height > 844)
      throw Error("Mapa fuera de la primera pantalla");
    await map.locator(".venue-pin").nth(10).waitFor();
    for (const width of [320, 390]) {
      await p.setViewportSize({ width, height: 844 });
      await checkLayout();
      await p.waitForFunction(() => {
        const pins = Array.from(document.querySelectorAll(".venue-pin"));
        return (
          pins.length === 11 &&
          pins.every((pin) => {
            const r = pin.getBoundingClientRect();
            return pin.contains(
              document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
            );
          })
        );
      });
    }
    await root.getByRole("searchbox").fill("Roblox");
    await root.getByRole("searchbox").press("Enter");
    await root.getByRole("heading", { name: "Roblox", exact: true }).waitFor();
    await click("Mapa");
    await root.getByText("Ya visité esta parada", { exact: false }).waitFor();
    await checkLayout();
    await click("✓ Ya visité esta parada");
    await click("Siguiente");
    await root
      .getByText("Avatar, Ghost Rider y WALL·E", { exact: true })
      .first()
      .waitFor();
    await click("Cerca de mí");
    await root.getByText("Apagar GPS").waitFor();
    await checkLayout();
    await click("Apagar GPS");
    await click("Paradas");
    await root.getByRole("searchbox").fill("koopa");
    await root.getByText("Castillo Koopa", { exact: true }).first().click();
    await click("Más");
    await checkLayout();
    await click("Mapa");
    await root.getByRole("button", { name: /Corta · 6/ }).click();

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
