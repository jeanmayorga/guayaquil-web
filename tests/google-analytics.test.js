import { expect, test } from "bun:test";
import { runInNewContext } from "node:vm";
import { googleAnalyticsInit } from "../src/lib/google-analytics";

const origin = "https://www.guayaquil.app";
const source = "https://www.ecuadorapi.com/consultar-cedula";
const campaign =
  "?utm_source=ecuadorapi.com&utm_medium=display&utm_campaign=cedulas_202612&utm_content=banner";

function initialConfig(path, navigator = {}) {
  const context = {
    window: { navigator },
    location: new URL(path, origin),
    document: { referrer: source + "?cedula=PRIVATE#SECRET" },
    URLSearchParams,
  };
  runInNewContext(googleAnalyticsInit, context);
  const commands = context.window.dataLayer.map((args) => Array.from(args));
  expect(commands.map(([name]) => name)).toEqual(["js", "config"]);
  expect(commands[1][1]).toBe("G-XZ3LY3G0C7");
  return commands[1][2];
}

for (const placement of ["banner", "modal"]) {
  test(`attributes the EcuadorAPI ${placement} without forwarding the rest of the URL`, () => {
    const query = campaign.replace("banner", placement);
    expect(initialConfig("/" + query + "&code=PRIVATE&q=SECRET#PRIVATE")).toEqual({
      page_location: origin + "/",
      page_referrer: source,
      campaign_source: "ecuadorapi.com",
      campaign_medium: "display",
      campaign_name: "cedulas_202612",
      campaign_content: placement,
    });
  });
}

test("ignores unrelated, incomplete, ambiguous and off-page campaigns", () => {
  for (const path of [
    "/",
    "/?utm_source=ecuadorapi.com",
    "/?q=SECRET#PRIVATE",
    "/eventos" + campaign,
    "/" + campaign.replace("ecuadorapi.com", "other.org"),
    "/" + campaign.replace("display", "other"),
    "/" + campaign.replace("cedulas_202612", "other"),
    "/" + campaign.replace("banner", "PRIVATE"),
    "/" + campaign + "&utm_source=other",
    "/" + campaign + "&utm_content=modal",
  ]) {
    expect(initialConfig(path)).toEqual({
      page_location: origin + new URL(path, origin).pathname,
      page_referrer: source,
    });
  }
});

test("omits campaign labels when the browser requests privacy", () => {
  for (const navigator of [{ doNotTrack: "1" }, { globalPrivacyControl: true }]) {
    expect(initialConfig("/" + campaign, navigator)).toEqual({
      page_location: origin + "/",
      page_referrer: source,
    });
  }
});
