const { test } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../server");

test("removed assessment endpoints return route not found", async () => {
  // The app is imported without starting a database connection.
  const server = await new Promise(resolve => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const [method, path] of [
      ["GET", "/api/assessments"],
      ["GET", "/api/assessments/my"],
      ["POST", "/api/assessments"],
      ["PUT", "/api/assessments/012345678901234567890123"],
      ["DELETE", "/api/assessments/012345678901234567890123"],
    ]) {
      const response = await fetch(origin + path, { method });
      assert.equal(response.status, 404, `${method} ${path}`);
      assert.equal((await response.json()).message, "Route not found");
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
