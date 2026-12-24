import test from "node:test";
import assert from "node:assert/strict";
import app from "../dist/app.js";

test("health endpoint returns the standard success shape", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    assert.notEqual(address, null);
    const response = await fetch(`http://127.0.0.1:${address.port}/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(typeof body.timestamp, "string");
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
