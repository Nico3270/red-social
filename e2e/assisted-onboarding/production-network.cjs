// Test processes only: a synthetic HTTPS origin resolves exclusively to loopback.
// Never imported by application code or used with a commercial datasource.
const dns = require("node:dns");
const testHost = "assisted-onboarding.test";
const allowed = new Set([testHost, "127.0.0.1", "localhost", "::1", "[::1]"]);
const lookup = dns.lookup;
dns.lookup = function (hostname, options, callback) {
  if (hostname !== testHost) return lookup.apply(this, arguments);
  if (typeof options === "function") {
    callback = options;
    options = {};
  }
  process.nextTick(() => options?.all
    ? callback(null, [{ address: "127.0.0.1", family: 4 }])
    : callback(null, "127.0.0.1", 4));
};
const promisesLookup = dns.promises.lookup.bind(dns.promises);
dns.promises.lookup = async function (hostname, options) {
  if (hostname !== testHost) return promisesLookup(hostname, options);
  if (options?.all) return options.family === 6 ? [] : [{ address: "127.0.0.1", family: 4 }];
  return { address: "127.0.0.1", family: 4 };
};
function check(input) {
  const url = input instanceof URL ? input : new URL(typeof input === "string" ? input : input.url);
  if (!allowed.has(url.hostname)) throw new Error("Isolated review blocked external HTTP communication");
}
const originalFetch = globalThis.fetch;
globalThis.fetch = (input, ...args) => {
  check(input);
  return originalFetch(input, ...args);
};
for (const name of ["node:http", "node:https"]) {
  const transport = process.getBuiltinModule(name), request = transport.request;
  transport.request = function (input, ...args) {
    if (typeof input === "string" || input instanceof URL) check(input);
    else if (!allowed.has(input.hostname || input.host || "localhost"))
      throw new Error("Isolated review blocked external HTTP communication");
    return request.call(this, input, ...args);
  };
  transport.get = function (...args) {
    const request = transport.request(...args);
    request.end();
    return request;
  };
}
