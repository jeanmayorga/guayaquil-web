import { test, expect } from "bun:test";
import { Webhook } from "standardwebhooks";
import { deliverCode } from "../src/lib/organizer/mail";
const key = Buffer.alloc(32, 7).toString("base64");
function signed(action, seconds = 0) {
  const payload = JSON.stringify({
    user: { email: "test@example.org" },
    email_data: { token: "000013", email_action_type: action },
  });
  const time = new Date(Date.now() + seconds * 1000);
  return new Request("https://example.org", {
    method: "POST",
    body: payload,
    headers: {
      "webhook-id": "ejemplo",
      "webhook-timestamp": Math.floor(+time / 1000).toString(),
      "webhook-signature": new Webhook(key).sign("ejemplo", time, payload),
    },
  });
}
test("solo los códigos firmados y vigentes llegan al buzón de la cuenta", async () => {
  const sent = [];
  async function send(_, options) {
    sent.push(options);
    return Response.json({});
  }
  for (const action of ["signup", "magiclink", "recovery"])
    expect((await deliverCode(signed(action), key, "test", send)).status).toBe(
      200,
    );
  const invalid = signed("recovery");
  invalid.headers.set("webhook-signature", "v1,abc");
  for (const req of [invalid, signed("recovery", -400), signed("email_change")])
    expect((await deliverCode(req, key, "test", send)).ok).toBeFalse();
  expect(sent.length).toBe(3);
  expect(sent[1].headers["Idempotency-Key"]).toBe("cuenta/ejemplo");
  expect(JSON.parse(sent[2].body)).toMatchObject({
    to: ["test@example.org"],
    text: expect.stringContaining("000013"),
  });
  expect(JSON.parse(sent[2].body).text).toContain("recuperar=1");
});
