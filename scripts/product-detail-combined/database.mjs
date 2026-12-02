import { execFileSync } from "node:child_process";
const name = "myckeo-product-detail-combined-20261201";
const label = "myckeo-product-detail-combined-20261201";
const docker = (args) =>
  execFileSync("docker", args, {
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  }).trim();
if (process.argv[2] === "create") {
  console.log(
    docker([
      "run",
      "--detach",
      "--rm",
      "--name",
      name,
      "--label",
      `myckeo.review=${label}`,
      "--tmpfs",
      "/var/lib/postgresql/data:rw",
      "--publish",
      "127.0.0.1:5545:5432",
      "--env",
      "POSTGRES_DB=myckeo_product_combined",
      "--env",
      "POSTGRES_USER=product_review",
      "--env",
      "POSTGRES_PASSWORD=local_review_only",
      "postgres:16",
    ]),
  );
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      docker([
        "exec",
        name,
        "pg_isready",
        "-h",
        "127.0.0.1",
        "-U",
        "product_review",
        "-d",
        "myckeo_product_combined",
      ]);
      ready = true;
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  if (!ready) throw new Error("Own PostgreSQL did not become ready");
  docker([
    "exec",
    name,
    "psql",
    "-U",
    "product_review",
    "-d",
    "myckeo_product_combined",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    `COMMENT ON DATABASE myckeo_product_combined IS '${label}'`,
  ]);
} else if (process.argv[2] === "stop") {
  if (
    docker([
      "inspect",
      "--format",
      '{{index .Config.Labels "myckeo.review"}}',
      name,
    ]) !== label
  )
    throw new Error("Wrong container owner");
  console.log(docker(["stop", name]));
} else throw new Error("Use create or stop");
