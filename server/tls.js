import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { isIP } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

function runOpenSsl(args) {
  try {
    execFileSync("openssl", args, { stdio: ["ignore", "ignore", "pipe"], timeout: 15_000 });
  } catch (error) {
    throw new Error(error.code === "ENOENT"
      ? "HTTPS requires OpenSSL on PATH."
      : "HTTPS could not generate a certificate with OpenSSL.", { cause: error });
  }
}

export function createLocalCertificateAuthority(dataDir) {
  const tlsDirectory = join(dataDir, "tls");
  const authorityDirectory = join(tlsDirectory, "ca");
  const certificatePath = join(authorityDirectory, "mermaid-ca.pem");
  const keyPath = join(authorityDirectory, "mermaid-ca-key.pem");
  if (!existsSync(authorityDirectory)) {
    mkdirSync(tlsDirectory, { recursive: true, mode: 0o700 });
    const pending = mkdtempSync(join(tlsDirectory, ".ca-"));
    const pendingKey = join(pending, "mermaid-ca-key.pem");
    try {
      runOpenSsl([
        "req", "-x509", "-newkey", "rsa:2048", "-sha256", "-nodes", "-days", "3650",
        "-subj", "/CN=Mermaid Code2Graph Local CA",
        "-addext", "basicConstraints=critical,CA:TRUE,pathlen:0",
        "-addext", "keyUsage=critical,keyCertSign,cRLSign",
        "-addext", "subjectKeyIdentifier=hash",
        "-out", join(pending, "mermaid-ca.pem"), "-keyout", pendingKey,
      ]);
      chmodSync(pendingKey, 0o600);
      try {
        renameSync(pending, authorityDirectory);
      } catch (error) {
        if (!["EEXIST", "ENOTEMPTY"].includes(error.code)) throw error;
      }
    } finally {
      rmSync(pending, { recursive: true, force: true });
    }
  }

  return {
    certificatePath,
    certificate: readFileSync(certificatePath),
    issue(addresses) {
      const ips = new Set(["127.0.0.1", "::1", ...addresses.filter(isIP)]);
      const names = ["DNS:localhost", ...Array.from(ips, (ip) => `IP:${ip}`)];
      const directory = mkdtempSync(join(tmpdir(), "mermaid-tls-"));
      const key = join(directory, "key.pem");
      const request = join(directory, "request.pem");
      const cert = join(directory, "cert.pem");
      const extensions = join(directory, "extensions.cnf");
      try {
        writeFileSync(extensions, [
          "basicConstraints=critical,CA:FALSE",
          "keyUsage=critical,digitalSignature,keyEncipherment",
          "extendedKeyUsage=serverAuth",
          "authorityKeyIdentifier=keyid",
          `subjectAltName=${names.join(",")}`,
        ].join("\n"));
        runOpenSsl([
          "req", "-new", "-newkey", "rsa:2048", "-nodes", "-subj", "/CN=localhost",
          "-keyout", key, "-out", request,
        ]);
        runOpenSsl([
          "x509", "-req", "-in", request, "-CA", certificatePath, "-CAkey", keyPath,
          "-set_serial", `0x${randomBytes(16).toString("hex")}`, "-days", "30", "-sha256",
          "-extfile", extensions, "-out", cert,
        ]);
        return { cert: readFileSync(cert), key: readFileSync(key) };
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    },
  };
}
