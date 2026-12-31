// Loaded only into the test server (npm run start:test). It answers Google's token endpoint, so the tests can
// go through the whole sign-in without a real Google account. The site itself has no such switch.
import { createHash } from "node:crypto";

const real = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  if (String(input?.url ?? input) !== "https://oauth2.googleapis.com/token") return real(input, init);
  const form = new URLSearchParams(String(init.body));
  const { challenge, claims } = JSON.parse(Buffer.from(form.get("code") ?? "", "base64url").toString("utf8"));
  const verified = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url") === challenge;
  if (!verified || form.get("client_secret") !== "test-secret") return Response.json({ error: "invalid_grant" }, { status: 400 });
  return Response.json({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.x` });
};
