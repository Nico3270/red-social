// Loopback-only TLS termination for the production test; certificates stay in /tmp.
const fs = require("node:fs");
const https = require("node:https");
const http = require("node:http");
const canonicalHost = "assisted-onboarding.test:5487";
const server = https.createServer({
  key: fs.readFileSync(process.env.ASSISTED_TEST_TLS_KEY),
  cert: fs.readFileSync(process.env.ASSISTED_TEST_TLS_CERT),
}, (request, response) => {
  if (request.headers.host !== canonicalHost) {
    response.writeHead(403).end();
    return;
  }
  const pathname = new URL(request.url, "https://assisted-onboarding.test").pathname;
  const authenticated = (request.headers.cookie || "").includes("authjs.session-token");
  const action = Boolean(request.headers["next-action"]);
  const upstream = http.request({
    hostname: "127.0.0.1", port: 5489, path: request.url, method: request.method,
    headers: { ...request.headers, host: canonicalHost, "x-forwarded-host": canonicalHost, "x-forwarded-proto": "https" },
  }, incoming => {
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/api/auth") || pathname === "/auth/login")
      console.log(JSON.stringify({ method:request.method, path:pathname, status:incoming.statusCode, authenticatedCookie:authenticated, action }));
    response.writeHead(incoming.statusCode, incoming.headers);
    incoming.pipe(response);
  });
  upstream.on("error", () => response.writeHead(502).end());
  request.pipe(upstream);
});
server.listen(5487, "127.0.0.1", () => console.log("Synthetic loopback TLS proxy ready"));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
