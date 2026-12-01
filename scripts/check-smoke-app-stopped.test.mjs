import { test } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { once } from "node:events";
import { verifySmokeApplicationStopped } from "./check-smoke-app-stopped.mjs";

async function listener() {
  const server = net.createServer((socket) => socket.destroy());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  return { server, port, env: { SMOKE_HOST: "127.0.0.1", SMOKE_PORT: String(port) } };
}

test("shutdown verification rejects an owned application that is still listening", async () => {
  const { server, env } = await listener();
  try {
    await assert.rejects(verifySmokeApplicationStopped(env), /SMOKE_APPLICATION_NOT_STOPPED/);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("shutdown verification accepts a closed owned application port", async () => {
  const { server, port, env } = await listener();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  assert.equal(await verifySmokeApplicationStopped(env), port);
});

test("shutdown verification rejects remote targets before opening a socket", async () => {
  await assert.rejects(verifySmokeApplicationStopped({ SMOKE_HOST: "remote.example.invalid", SMOKE_PORT: "3100" }), /SMOKE_APPLICATION_UNAUTHORIZED/);
  await assert.rejects(verifySmokeApplicationStopped({ SMOKE_BASE_URL: "https://preview.example.invalid" }), /SMOKE_APPLICATION_UNAUTHORIZED/);
});
