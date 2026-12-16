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
  p.setDefaultTimeout(60000);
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
  await p.waitForLoadState("load");

  await p.locator("button[type=submit]").first().click();
  await p.getByText(next, { exact: true }).first().waitFor();
  console.log(next);
}
try {
  const c = await register("customer", 360);
  await save(
    c,
    { address: "Test street", location: "Pune" },
    "Recent bookings",
  );
  await c.context().clearCookies();
  await c.goto(base + "/login");
  await c.locator("[name=email]").fill(email("customer"));
  await c.locator("[name=password]").fill(password);
  await c.locator("form button").click();
  await c.waitForURL("**/customer/dashboard");
  await c.getByText("Recent bookings").waitFor();
  for (const width of [360, 768, 1440]) {
    await c.setViewportSize({ width, height: 900 });
    assert.ok(
      await c.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await c.screenshot({
      path: "competition/evidence/screenshots/customer-" + width + ".png",
    });
    if (width === 360) {
      await c.getByRole("button", { name: "Open menu" }).click();
      await c.getByRole("button", { name: "Close menu" }).click();
    }
  }
  await c.getByRole("link", { name: "My Vehicles", exact: true }).click();
  await c.getByText("Add Your First Vehicle").click();
  await c.locator("select[name=type]").selectOption("Bike");
  await save(
    c,
    { registration: tag, make: "Test", model: "Bike" },
    "Vehicle added",
  );
  await c.getByText("Vehicle details").click();
  await c.getByText("Edit", { exact: true }).click();
  await c.waitForURL("**/vehicles?edit=*");
  const id = new URL(c.url()).searchParams.get("edit");
  await save(c, { model: "Roadster" }, "Vehicle updated");
  await c.getByRole("heading", { name: "Test Roadster" }).waitFor();
  await c.getByText("Add vehicle", { exact: true }).click();
  await c.locator("select[name=type]").selectOption("Car");
  await save(
    c,
    { registration: "AB" + tag, make: "Test", model: "RemoveMe" },
    "Vehicle added",
  );
  const removable = c
    .getByRole("heading", { name: "Test RemoveMe" })
    .locator("..");
  await removable.getByText("Vehicle details").click();
  c.once("dialog", (dialog) => dialog.accept());
  await removable.getByText("Remove", { exact: true }).click();
  await c.getByText("Vehicle removed").waitFor();
  for (const title of [
    "Service History",
    "My Reviews",
    "Notifications",
    "Profile Settings",
    "Help & Support",
    "My Bookings",
  ]) {
    await c.locator("aside").getByRole("link", { name: title }).click();
    await c.getByRole("heading", { name: title, exact: true }).waitFor();
    if (title === "Profile Settings") {
      await save(c, { location: "Pune Central" }, "Profile updated");
      await c.getByText("Pune Central", { exact: true }).waitFor();
    }
  }
  const other = await register("other", 360);
  await save(
    other,
    { address: "Other street", location: "Pune" },
    "Recent bookings",
  );
  const attempt = await other.request.post(base + "/api/customer", {
    headers: { Origin: base },
    form: { action: "remove", id },
  });
  assert.equal(attempt.status(), 404);
  console.log("Customer login, dashboard, garage edit and isolation passed");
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
    await m.locator("[name=" + k + "]").setInputFiles({
      name: "example.png",
      mimeType: "image/png",
      buffer: await m.screenshot(),
    });
  await save(m, {}, "Review and submit");
  await save(m, {}, "PENDING VERIFICATION").catch(async (e) => {
    console.log((await m.locator("body").innerText()).slice(0, 300));
    throw e;
  });
  const post = async (page, form, route = "/api/mechanic") =>
    page.request.post(base + route, { headers: { Origin: base }, form });
  const work = async (form, status = 200) =>
    assert.equal((await post(m, form)).status(), status);
  const check = async (approved) => {
    assert.equal(
      (await post(m, { id: randomUUID() }, "/api/bookings/accept")).status(),
      approved ? 409 : 403,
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
  const actions = process.argv.includes("--reject")
    ? ["REJECTED"]
    : ["UNDER_REVIEW", "APPROVED", "SUSPENDED"];
  for (const action of actions) {
    const row = a.locator("details").filter({ hasText: email("mechanic") });
    await row.locator("summary").click();
    await row.locator("select").selectOption(action);
    await row.locator("input[name=note]").fill("Test decision");
    await row.locator("button").click();
    await row.locator("summary").filter({ hasText: action }).waitFor();
    if (action === "APPROVED") {
      await check(false);
      await m.context().clearCookies();
      await m.goto(base + "/login");
      await m.locator("[name=email]").fill(email("mechanic"));
      await m.locator("[name=password]").fill(password);
      await m.locator("form button").click();
      await m.waitForURL("**/mechanic/dashboard");
      await m.getByText("Go online", { exact: true }).click();
      await m.getByText("Go offline", { exact: true }).waitFor();
      await work({ action: "availability", revision: "1", online: "no" }, 409);
      for (const width of [360, 768, 1440]) {
        await m.setViewportSize({ width, height: 900 });
        assert.ok(
          await m.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await m.screenshot({
          path: "competition/evidence/screenshots/mechanic-" + width + ".png",
        });
        if (width === 360) {
          await m.getByRole("button", { name: "Open menu" }).click();
          await m.getByRole("button", { name: "Close menu" }).click();
        }
      }
      console.log("Mechanic login, availability and layouts passed");
    }
    await check(action === "APPROVED");
    if (action === "APPROVED") {
      await c.goto(base + "/customer/find?location=Pune");
      const card = c
        .locator("div.space-y-4")
        .filter({ has: c.getByText(tag, { exact: true }) })
        .last();
      await card.getByText("Book Now").click();
      await c
        .locator("textarea[name=problem]:visible")
        .fill("Check engine " + tag);
      await c.getByText("Send request", { exact: true }).first().click();
      await c.getByText("Booking request saved").waitFor();
      await c.getByText("REQUESTED", { exact: true }).click();
      await c.getByText("Check engine " + tag).waitFor();
      await other.goto(base + "/customer/bookings");
      assert.equal(
        await other.getByText("REQUESTED", { exact: true }).count(),
        0,
      );
      const reference = (await c.getByText(/^Reference /).innerText()).split(
        " ",
      )[1];
      const blocked = await other.request.post(base + "/api/customer", {
        headers: { Origin: base },
        form: { action: "cancel", id: reference },
      });
      assert.equal(blocked.status(), 409);
      c.once("dialog", (dialog) => dialog.accept());
      await c.getByText("Cancel request", { exact: true }).click();
      await c.getByText("CANCELLED", { exact: true }).waitFor();
      console.log("Owner-only cancellation passed");
      const mechanic = (
        await db.query("select id from auth_user where email=$1", [
          email("mechanic"),
        ])
      ).rows[0].id;
      const book = async () => {
        assert.equal(
          (
            await post(
              c,
              {
                action: "book",
                id,
                mechanic,
                service: "General Repair",
                address: "Test street",
                problem: "Inspection",
              },
              "/api/customer",
            )
          ).status(),
          200,
        );
        return (
          await db.query(
            "select id from bookings where mechanic=$1 and status='REQUESTED'",
            [mechanic],
          )
        ).rows[0].id;
      };
      const rejected = await book();
      await work({ action: "reject", status: "REQUESTED", id: rejected });
      const job = await book();
      const accept = { action: "advance", status: "REQUESTED", id: job };
      await work({ action: "availability", revision: "3", online: "no" });
      await work(accept, 403);
      await work({ action: "availability", revision: "4", online: "yes" });
      await db.query("update auth_user set role='MECHANIC' where email=$1", [
        email("other"),
      ]);
      try {
        await db.query(
          "update profiles set state='APPROVED' where id=(select id from auth_user where email=$1)",
          [email("other")],
        );
        assert.equal(
          (await post(other, { ...accept, status: "ACCEPTED" })).status(),
          409,
        );
        const race = await Promise.all([post(m, accept), post(m, accept)]);
        assert.deepEqual(race.map((r) => r.status()).sort(), [200, 409]);
        assert.equal(
          (await post(other, { ...accept, status: "ACCEPTED" })).status(),
          409,
        );
      } finally {
        await db.query(
          "update profiles set state='COMPLETE' where id=(select id from auth_user where email=$1)",
          [email("other")],
        );
        await db.query("update auth_user set role='CUSTOMER' where email=$1", [
          email("other"),
        ]);
      }
      for (const status of ["ACCEPTED", "ON_THE_WAY", "ARRIVED"])
        await work({
          ...accept,
          status,
          estimate: "700",
          scope: "Inspect and repair",
        });
      await work({ ...accept, status: "ESTIMATE_APPROVED" }, 409);
      await c.goto(base + "/customer/bookings");
      await c.getByText("ESTIMATE PENDING", { exact: true }).click();
      await c.getByText("Approve estimate", { exact: true }).click();
      await c.getByText("Estimate approved", { exact: true }).first().waitFor();
      for (const status of ["ESTIMATE_APPROVED", "SERVICE_IN_PROGRESS"])
        await work({ ...accept, status });
      await m.goto(base + "/mechanic/completed");
      await m.getByText("Reference " + job).waitFor();
      console.log(
        "Rejection, offline guard, concurrent acceptance, isolation, estimate approval and completion passed",
      );
    }
    if (action === "APPROVED") {
      const service = {
        action: "service",
        name: "Oil Change",
        description: "Maintenance",
        price: "300",
        types: "Bike",
      };
      await work({ ...service, revision: "5" });
      await work({
        ...service,
        revision: "6",
        original: "Oil Change",
        price: "400",
      });
      await m.goto(base + "/mechanic/services");
      await m.getByRole("heading",{name:"Oil Change · from ₹400"}).waitFor({timeout:15000}).catch(async e=>{console.log((await m.locator("main").innerText()).slice(0,450));throw e});
      await work({ action: "delete", revision: "7", original: "Oil Change" });
      await work({
        action: "area",
        revision: "8",
        address: "Test street",
        location: "Pune",
        radius: "20",
        point: "",
        doorstep: "Yes",
      });
      await work({ action: "bio", revision: "9", bio: "Test profile" });
      await m.goto(base + "/mechanic/area");
      await m.getByText("Pune · 20 km").waitFor();
      for (const section of [
        "requests",
        "active",
        "services",
        "area",
        "availability",
        "earnings",
        "transactions",
        "reviews",
        "profile",
        "verification",
        "settings",
        "help",
      ]) {
        await m.setViewportSize({ width: 360, height: 900 });
        await m.goto(base + "/mechanic/" + section);
        await m.locator("main").waitFor();
        assert.ok(
          await m.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          section,
        );
      }
      console.log("Services, coverage, bio and mobile pages passed");
    }
    if (action === "REJECTED") {
      await m.goto(base + "/mechanic/verification");
      await m.getByText("Test decision").waitFor();
      await m.getByText("Revise application").click();
      await m.waitForURL("**/portal/mechanic");
      await m.locator("[name=business]").waitFor();
      console.log("Revision after rejection passed");
    }
    console.log(action);
  }
} finally {
  await db.query("update profiles set online=false where id=(select id from auth_user where email=$1)",[email("mechanic")]);
  await db.query("update auth_user set role='CUSTOMER' where email=$1", [
    email("reviewer"),
  ]);
  await db.end();
  await browser.close();
}
