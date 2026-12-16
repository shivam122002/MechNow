import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import env from "@next/env";
import pg from "pg";
env.loadEnvConfig(process.cwd(), true);
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const base = "http://localhost:3000";
const browser = await chromium.launch({ channel: "msedge" });
const tag = randomUUID().slice(0, 8);
const password = randomUUID();
const email = (role) => role + tag + "@example.test";
async function register(role, width) {
  const p = await browser.newPage({ viewport: { width, height: 900 } });
  p.setDefaultTimeout(12000);
  await p.goto(
    base + (role === "mechanic" ? "/mechanic/register" : "/register"),
  );
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  for (const [key, value] of Object.entries({
    name: "Check " + role,
    phone: "9876543210",
    email: email(role),
    password,
    confirm: password,
  }))
    await p.locator("[name=" + key + "]").fill(value);
  await p.locator("form button").click();
  await p.getByText(/Open the verification link/).waitFor();
  for (let attempt = 0; attempt < 20; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const log = await readFile(".next/dev/logs/next-development.log", "utf8");
    const link = log
      .split("\n")
      .filter((l) => l.includes("Verify your MECHNOW account"))
      .map(
        (l) =>
          JSON.parse(l).message.match(
            /http:\/\/localhost:3000\/api\/auth\/verify-email[^"]+/,
          )?.[0],
      )
      .find(
        (url) =>
          url &&
          Buffer.from(
            new URL(url).searchParams.get("token").split(".")[1],
            "base64url",
          )
            .toString()
            .includes(email(role)),
      );
    if (link) {
      await p.goto(link);
      await p.waitForURL(
        "**/portal/" + (role === "mechanic" ? "mechanic" : "customer"),
      );
      return p;
    }
  }
  throw Error("No local verification link");
}
async function save(p, fields, next) {
  for (const [k, v] of Object.entries(fields))
    await p.locator("[name=" + k + "]").fill(v);
  await p.locator("button[type=submit]").first().click();
  await p.getByText(next, { exact: true }).first().waitFor();
  console.log(next);
}
try {
  const c = await register("customer", 360);
  await save(c, { address: "Test street", location: "Pune" }, "My vehicles");
  await save(
    c,
    { registration: tag, model: "Test bike" },
    "Test bike · " + tag.toUpperCase(),
  );
  const m = await register("mechanic", 768);
  await save(m, { business: tag, detail: "Pune" }, "Professional experience");
  await m.reload();
  await save(
    m,
    { years: "5", specialization: "Brakes" },
    "Services and vehicles",
  );
  await m.locator("[name=services]").first().check();
  await m.locator("[name=vehicles]").first().check();
  await save(m, {}, "Service area");
  await save(m, { location: "Pune", radius: "10" }, "Identity and documents");
  for (const k of ["identity", "support"])
    await m
      .locator("[name=" + k + "]")
      .setInputFiles({
        name: "example.png",
        mimeType: "image/png",
        buffer: await m.screenshot(),
      });
  await save(m, {}, "Review and submit");
  await save(m, {}, "PENDING VERIFICATION");
  const check = async (approved) => {
    assert.equal(
      (await m.request.post(base + "/api/bookings/accept")).status(),
      approved ? 503 : 403,
    );
    await c.goto(base + "/find-mechanic?location=Pune");
    assert.equal(
      await c.getByText(tag, { exact: true }).count(),
      approved ? 1 : 0,
    );
  };
  await check(false);
  const a = await register("reviewer", 1440);
  await db.query("update auth_user set role='ADMIN' where email=$1", [
    email("reviewer"),
  ]);
  await a.goto(base + "/portal/admin");
  const actions = process.argv.includes("--reject") ? ["REJECTED"] : ["APPROVED", "SUSPENDED"];
  for (const action of actions) {
    const row = a.locator("details").filter({ hasText: email("mechanic") });
    await row.locator("summary").click();
    await row.locator("select").selectOption(action);
    await row.locator("input[name=note]").fill("Test decision");
    await row.locator("button").click();
    await row.locator("summary").filter({ hasText: action }).waitFor();
    await check(action === "APPROVED");
    console.log(action);
  }
} finally {
  await db.query("update auth_user set role='CUSTOMER' where email=$1", [
    email("reviewer"),
  ]);
  await db.end();
  await browser.close();
}
