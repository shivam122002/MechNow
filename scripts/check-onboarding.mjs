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
  await save(m, { address: "Test street", location: "Pune", radius: "10" }, "Identity and documents");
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
      approved ? 404 : 403,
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
  await a.context().clearCookies();
  await a.goto(base + "/login");
  await a.locator("[name=email]").fill(email("reviewer"));
  await a.locator("[name=password]").fill(password);
  await a.locator("form button").click();
  await a.waitForURL("**/admin/dashboard");
  await a.getByText("Marketplace overview").waitFor({ timeout: 20000 });
  a.on("dialog", (dialog) => dialog.accept());
  const applicant = (
    await db.query("select id from auth_user where email=$1", [
      email("mechanic"),
    ])
  ).rows[0].id;
  const customerID = (
    await db.query("select id from auth_user where email=$1", [email("other")])
  ).rows[0].id;
  const admin = async (form) => {
    const result = await post(a, form, "/api/admin");
    assert.equal(result.status(), 200);
    return (await result.json()).target;
  };
  const doc = base + "/api/admin?key=identity&id=" + applicant;
  assert.equal((await a.request.get(doc)).status(), 200);
  assert.equal((await c.request.get(doc)).status(), 403);
  assert.equal(
    (
      await post(
        c,
        {
          action: "SUSPEND",
          entity: "customers",
          id: customerID,
          note: "Denied",
        },
        "/api/admin",
      )
    ).status(),
    403,
  );
  if (!process.argv.includes("--reject")) {
    for (const width of [360, 768, 1440]) {
      await a.setViewportSize({ width, height: 960 });
      assert.ok(
        await a.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await a.screenshot({
        path: "competition/evidence/screenshots/admin-" + width + ".png",
        mask: [a.locator("tbody")],
        maskColor: "#eaf6f2",
      });
      if (width === 360) {
        await a.getByRole("button", { name: "Open menu" }).click();
        await a.getByRole("button", { name: "Close menu" }).click();
      }
    }
    for (const section of [
      "reports",
      "audit",
      "settings",
      "admins",
      "customers",
      "mechanics",
      "bookings",
      "complaints",
      "services",
      "reviews",
    ]) {
      await a.goto(base + "/admin/" + section);
      await a.locator("main").waitFor({ timeout: 15000 });
      assert.equal(await a.locator("main [role=alert]").count(), 0, section);
      await a.setViewportSize({ width: 360, height: 960 });
      assert.ok(
        await a.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        section,
      );
    }
    await a.setViewportSize({ width: 1440, height: 960 });
    console.log(
      "Admin login, protected downloads, mobile sections and dashboard passed",
    );
  }
  const actions = process.argv.includes("--reject")
    ? ["REJECTED"]
    : ["UNDER_REVIEW", "APPROVED", "SUSPENDED"];
  for (const action of actions) {
    await a.goto(
      base + "/admin/applications?q=" + encodeURIComponent(email("mechanic")),
    );
    await a.getByRole("link", { name: "Review", exact: true }).click();
    await a.locator("select[name=decision]").selectOption(action);
    await a.locator("textarea[name=note]").fill("Test decision");
    const response = a.waitForResponse(
      (r) => r.url() === base + "/api/profile",
    );
    await a.getByRole("button", { name: "Record decision" }).click();
    assert.equal((await response).status(), 200);
    await a.getByText("Changes saved and recorded").waitFor();
    assert.equal(
      (await db.query("select state from profiles where id=$1", [applicant]))
        .rows[0].state,
      action,
    );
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
      assert.equal(blocked.status(), 404);
      await c.getByText("Cancel booking", { exact: true }).first().click();
      await c.getByLabel("Cancellation reason").first().fill("Plans changed");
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
          404,
        );
        const race = await Promise.all([post(m, accept), post(m, accept)]);
        assert.deepEqual(race.map((r) => r.status()).sort(), [200, 409]);
        assert.equal(
          (await post(other, { ...accept, status: "ACCEPTED" })).status(),
          404,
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
          ...(status === "ARRIVED" ? { estimate: "700", scope: "Inspect and repair" } : {}),
        });
      await work({ ...accept, status: "ESTIMATE_APPROVED" }, 409);
      await c.goto(base + "/customer/bookings");
      await c.getByText("ESTIMATE PENDING", { exact: true }).click();
      await c.getByText("Reject estimate", { exact: true }).click();
      await c.getByLabel("Reason for rejection").fill("Please revise scope");
      await c.getByText("Request revision", { exact: true }).click();
      await c.getByText(/Awaiting revision/).first().waitFor();
      await work({ ...accept, status:"ARRIVED", round:"1", estimate:"700", scope:"Revised repair" });
      await c.reload();
      await c.getByText("Approve estimate", { exact: true }).click();
      await c.getByText("Estimate approved", { exact: true }).first().waitFor();
      for (const status of ["ESTIMATE_APPROVED", "SERVICE_IN_PROGRESS"])
        await work({ ...accept, status, round:"1" });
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
      await m
        .getByRole("heading", { name: "Oil Change · from ₹400" })
        .waitFor({ timeout: 15000 })
        .catch(async (e) => {
          console.log((await m.locator("main").innerText()).slice(0, 450));
          throw e;
        });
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
      const target = {
        entity: "customers",
        id: customerID,
        note: "Synthetic test",
      };
      await admin({ ...target, action: "SUSPEND" });
      assert.equal(
        (
          await post(
            other,
            { action: "profile", location: "Test", address: "Test" },
            "/api/customer",
          )
        ).status(),
        401,
      );
      const signIn = () =>
        other.request.post(base + "/api/auth/sign-in/email", {
          headers: { Origin: base },
          data: { email: email("other"), password },
        });
      assert.equal((await signIn()).ok(), false);
      await admin({ ...target, action: "REACTIVATE" });
      assert.equal((await signIn()).ok(), true);
      const category = {
        entity: "services",
        action: "SAVE",
        name: "Test " + tag,
        types: "Bike",
        note: "Test inactive category",
      };
      const serviceID = await admin(category);
      await admin({ ...category, id: serviceID, description: "Updated" });
      const booking = (
        await db.query(
          "select id from bookings where mechanic=$1 and status='COMPLETED'",
          [applicant],
        )
      ).rows[0].id;
      await a.goto(base + "/admin/bookings?id=" + booking);
      await a.getByText("Open complaint", { exact: true }).waitFor();
      const ticket = await admin({
        entity: "complaints",
        action: "OPEN",
        id: booking,
        note: "Test complaint",
      });
      for (const action of ["UNDER_REVIEW", "RESOLVED", "CLOSED"])
        await admin({
          entity: "complaints",
          action,
          id: ticket,
          note: "Test " + action,
        });
      assert.equal(
        (
          await db.query("select count(*) from admin_audit where target=$1", [
            ticket,
          ])
        ).rows[0].count,
        "4",
      );
      await a.goto(base + "/admin/complaints?id=" + ticket);
      await a.getByText("This case is closed.").waitFor();
      console.log(
        "Customer controls, service changes, complaint lifecycle and audit passed",
      );
    }
    if (action === "SUSPENDED") {
      const reactivated = await post(
        a,
        { id: applicant, decision: "APPROVED", note: "Test reactivation" },
        "/api/profile",
      );
      assert.equal(reactivated.status(), 200);
      await check(false);
      console.log("Reactivation remains offline");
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
  await db.query(
    "update profiles set online=false where id=(select id from auth_user where email=$1)",
    [email("mechanic")],
  );
  await db.query("update auth_user set role='CUSTOMER' where email=$1", [
    email("reviewer"),
  ]);
  await db.end();
  await browser.close();
}
