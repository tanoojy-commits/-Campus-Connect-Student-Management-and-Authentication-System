const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { JSDOM, VirtualConsole } = require("jsdom");

const dist = path.join(__dirname, "..", "frontend", "dist");
const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const scriptPath = html.match(/src="(\/assets\/[^\"]+\.js)"/)?.[1];
assert.ok(scriptPath, "Build the frontend before running production rendering tests");
const bundle = fs.readFileSync(path.join(dist, scriptPath), "utf8");

let server;
let origin;
let role;

before(async () => {
  // Only synthetic, read-only responses are used. No database is connected.
  server = http.createServer((req, res) => {
    const profile = { _id: "example", name: "Example User", role, studentId: "TEST001", department: "Computer Science", year: 1 };
    const data = {
      "/api/students/profile": profile,
      "/api/students/stats": { totalStudents: 1, totalDepartments: 1, departmentCounts: [], recentStudents: [], presentToday: 0, absentToday: 0, pendingLeaves: 0, totalAnnouncements: 0 },
      "/api/attendance/my-summary": { total: 0, present: 0, absent: 0, percentage: 0 },
      "/api/leaves/my": [],
      "/api/announcements": [],
      "/api/activity-logs": [],
      "/api/timetables": [],
      "/api/timetables/my": [],
    }[req.url.split("?")[0]];
    res.writeHead(data === undefined ? 404 : 200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: data !== undefined, data }));
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function render(route, fixtureRole, expected, checks = {}) {
  role = fixtureRole;
  const errors = [];
  const console = new VirtualConsole();
  console.on("jsdomError", (error) => errors.push(error.message));
  console.on("error", (error) => errors.push(String(error)));
  const dom = new JSDOM(html, { url: origin + route, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: console });
  try {
    if (fixtureRole) dom.window.sessionStorage.setItem("cc_token", "synthetic-ui-fixture");
    dom.window.eval(bundle);
    const deadline = Date.now() + 5000;
    while (!dom.window.document.body.textContent.includes(expected) && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 30));
    }
    assert.ok(dom.window.document.body.textContent.includes(expected), `Expected ${expected} at ${route}`);
    for (const href of checks.links || []) {
      assert.ok(dom.window.document.querySelector(`a[href="${href}"]`), `Missing link ${href} at ${route}`);
    }
    if (checks.noAssessments) assert.doesNotMatch(dom.window.document.body.textContent, /assessments/i);
    if (checks.unifiedLogin) {
      assert.equal(dom.window.document.querySelector('a[href="/admin/login"]'), null);
      assert.doesNotMatch(dom.window.document.body.textContent, /administrator login|administrator portal|student portal/i);
      if (route === "/login" || route === "/admin/login") {
        assert.ok(dom.window.document.querySelector('input[type="email"]'));
        assert.ok(dom.window.document.querySelector('input[type="password"]'));
        assert.equal(dom.window.document.querySelector("select"), null);
      }
    }
    if (checks.pathname) assert.equal(dom.window.location.pathname, checks.pathname);
    assert.deepEqual(errors, []);
  } finally {
    dom.window.close();
  }
}

test("production homepage offers common login and registration", () => render("/", null, "CampusConnect", { links: ["/login", "/register"], unifiedLogin: true }));
test("production common login renders", () => render("/login", null, "Sign in to your CampusConnect account.", { unifiedLogin: true }));
test("old admin login redirects to common login", () => render("/admin/login", null, "Sign in to your CampusConnect account.", { pathname: "/login", unifiedLogin: true }));
test("production student dashboard renders with a synthetic profile", () => render("/student/dashboard", "student", "Welcome, Example User"));
test("production admin dashboard renders with synthetic data", () => render("/admin/dashboard", "admin", "Administration dashboard"));
test("admin and student navigation show timetable without assessments", async () => {
  await render("/admin/dashboard", "admin", "Administration dashboard", { links: ["/admin/timetable"], noAssessments: true });
  await render("/student/dashboard", "student", "Welcome, Example User", { links: ["/student/timetable"], noAssessments: true });
});
test("old assessment pages redirect to the homepage", async () => {
  await render("/admin/assessments", null, "CampusConnect", { pathname: "/" });
  await render("/student/assessments", null, "CampusConnect", { pathname: "/" });
});
test("production activity logs render", () => render("/admin/activity-logs", "admin", "Read-only history"));
test("production timetable pages render", async () => {
  await render("/admin/timetable", "admin", "Timetable management");
  await render("/student/timetable", "student", "Today’s classes");
});
