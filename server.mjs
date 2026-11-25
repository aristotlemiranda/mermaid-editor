import { X509Certificate } from "node:crypto";
import { networkInterfaces } from "node:os";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { createWorkspaceServer } from "./server/app.js";
import { createLocalCertificateAuthority } from "./server/tls.js";
import { defaultDataDir } from "./server/workspace-store.js";
import { productName } from "./shared/product.js";

const usage = "Usage: node server.mjs [--port 1-65535] [--host auto] [--https]";
const loopback = "127.0.0.1";
const certificateCheckInterval = 5_000;
const day = 24 * 60 * 60 * 1000;

function networkAddresses() {
  const addresses = Object.values(networkInterfaces())
    .flat()
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address);
  return [...new Set(addresses)].sort();
}

export function startServer(args = process.argv.slice(2)) {
  let values;
  try {
    ({ values } = parseArgs({
      args,
      options: {
        port: { type: "string", default: "5173" },
        host: { type: "string" },
        https: { type: "boolean" },
      },
    }));
  } catch {
    throw new Error(usage);
  }
  if (!/^\d+$/.test(values.port) || (values.host !== undefined && values.host !== "auto"))
    throw new Error(usage);
  const port = Number(values.port);
  if (port < 1 || port > 65535)
    throw new Error("The port must be between 1 and 65535.");

  const networkAccess = values.host === "auto";
  const dataDir = process.env.MERMAID_DATA_DIR || defaultDataDir;
  const protocol = values.https ? "https" : "http";
  let addresses = networkAccess ? networkAddresses() : [];
  const authority = values.https ? createLocalCertificateAuthority(dataDir) : undefined;
  const tls = authority?.issue(addresses);
  const server = createWorkspaceServer({ dataDir, networkAccess, tls });
  const logNetworkUrls = () => {
    for (const address of addresses) console.log(`Network: ${protocol}://${address}:${port}`);
  };
  server.on("error", (error) => {
    console.error(
      error.code === "EADDRINUSE"
        ? `Port ${port} is already in use.`
        : "The local workspace server could not start.",
    );
    process.exitCode = 1;
  });
  server.listen(port, networkAccess ? "0.0.0.0" : loopback, () => {
    console.log(`${productName}: ${protocol}://${loopback}:${port}`);
    logNetworkUrls();
    if (!authority) return;

    console.log(`Trust this certificate on client devices: ${authority.certificatePath}`);
    let expiresAt = Date.parse(new X509Certificate(tls.cert).validTo);
    let refreshFailed = false;
    const refresh = setInterval(() => {
      const currentAddresses = networkAccess ? networkAddresses() : [];
      const addressChanged = currentAddresses.join(",") !== addresses.join(",");
      if (!addressChanged && expiresAt - Date.now() > day) return;
      try {
        const next = authority.issue(currentAddresses);
        server.setSecureContext(next);
        expiresAt = Date.parse(new X509Certificate(next.cert).validTo);
        addresses = currentAddresses;
        refreshFailed = false;
        if (addressChanged) logNetworkUrls();
      } catch {
        if (!refreshFailed) console.error("HTTPS could not refresh the server certificate.");
        refreshFailed = true;
      }
    }, certificateCheckInterval);
    refresh.unref();
    server.once("close", () => clearInterval(refresh));
  });
  return server;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    startServer();
  } catch (error) {
    console.error(
      /^(Usage:|The port|HTTPS )/.test(error.message)
        ? error.message
        : "The local workspace server could not start.",
    );
    process.exitCode = 1;
  }
}
