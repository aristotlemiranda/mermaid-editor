import { pathToFileURL } from "node:url";
import { createWorkspaceServer } from "./server/app.js";
import { productName } from "./shared/product.js";

export function startServer(args = process.argv.slice(2)) {
  let port = 5173;
  if (args.length) {
    if (args.length !== 2 || args[0] !== "--port" || !/^\d+$/.test(args[1]))
      throw new Error("Usage: node server.mjs [--port 1-65535]");
    port = Number(args[1]);
    if (port < 1 || port > 65535)
      throw new Error("The port must be between 1 and 65535.");
  }
  const server = createWorkspaceServer();
  server.on("error", (error) => {
    console.error(
      error.code === "EADDRINUSE"
        ? `Port ${port} is already in use.`
        : "The local workspace server could not start.",
    );
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () =>
    console.log(`${productName}: http://127.0.0.1:${port}`),
  );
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
      error.message.startsWith("Usage:") || error.message.startsWith("The port")
        ? error.message
        : "The local workspace server could not start.",
    );
    process.exitCode = 1;
  }
}
