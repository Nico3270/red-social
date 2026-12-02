import { execFileSync } from "node:child_process";
const name = "myckeo-product-detail-review-20261201";
const label = "myckeo-product-detail-premium-v1-20261201";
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
      "127.0.0.1:5544:5432",
      "--env",
      "POSTGRES_DB=myckeo_product_review",
      "--env",
      "POSTGRES_USER=product_review",
      "--env",
      "POSTGRES_PASSWORD=local_review_only",
      "postgres:16",
    ]),
  );
  for (let i = 0; i < 30; i++) {
    try {
      docker([
        "exec",
        name,
        "pg_isready",
        "-U",
        "product_review",
        "-d",
        "myckeo_product_review",
      ]);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  docker([
    "exec",
    name,
    "psql",
    "-U",
    "product_review",
    "-d",
    "myckeo_product_review",
    "-v",
    "ON_ERROR_STOP=1",
    "-c",
    `COMMENT ON DATABASE myckeo_product_review IS '${label}'`,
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
