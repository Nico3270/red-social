import net from "node:net";
import { pathToFileURL } from "node:url";
import { assertSmokeApplicationEnvironment } from "./smoke-database-safety.mjs";

export async function verifySmokeApplicationStopped(env = process.env) {
  const { host, port } = assertSmokeApplicationEnvironment(env);
  await new Promise((resolve, reject) => {
    const socket = net.createConnection({ host, port });
    const fail = () => {
      socket.destroy();
      reject(new Error("SMOKE_APPLICATION_NOT_STOPPED: loopback application port is still listening or could not be verified."));
    };
    socket.setTimeout(1_000, fail);
    socket.once("connect", fail);
    socket.once("error", (error) => {
      socket.destroy();
      if (error.code === "ECONNREFUSED") resolve();
      else fail();
    });
  });
  return port;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const port = await verifySmokeApplicationStopped();
    console.log(`[smoke-cleanup] owned application port ${port} closed.`);
  } catch {
    console.error("SMOKE_APPLICATION_NOT_STOPPED: loopback application shutdown verification failed.");
    process.exitCode = 1;
  }
}
