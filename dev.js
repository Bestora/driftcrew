import http from "node:http";
import { readFile, watch } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { WebSocketServer } from "ws";
const local = "http://127.0.0.1:4331",
  secret = () => randomBytes(18).toString("hex"),
  key = secret(),
  room = secret();
let origin = local,
  host;
const server = http.createServer((req, res) => {
  const path = req.url.split("?")[0];
  const file = path === "/" ? "index.html" : path.slice(1);
  if (!/^[a-zA-Z0-9_/-]+\.(js|html|css|woff2|LICENSE)$/.test(file)) {
    res.writeHead(404);
    return res.end();
  }
  readFile("public/" + file, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {
      "Content-Type":
        {
          html: "text/html; charset=utf-8",
          js: "text/javascript",
          css: "text/css",
          woff2: "font/woff2",
        }[file.split(".").pop()] || "text/plain",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    });
    res.end(
      file === "index.html"
        ? data
            .toString()
            .replace("<!--dev-->", "<script>window.dev=true</script>")
        : data,
    );
  });
});
const hub = new WebSocketServer({ server, maxPayload: 16384 });
const send = (s, m) => {
  if (s?.readyState === 1) s.send(JSON.stringify(m));
};
function link() {
  send(host, { link: origin + "/#" + room });
}
hub.on("connection", (s, r) => {
  if (![local, origin].includes(r.headers.origin)) return s.close();
  let count = 0;
  const timer = setInterval(() => (count = 0), 1000);
  s.on("close", () => clearInterval(timer));
  s.on("message", (raw) => {
    if (++count > 40) return s.close();
    try {
      const m = JSON.parse(raw);
      if (!s.role) {
        if (m.auth === key && r.headers.origin === local) {
          host = s;
          s.role = "host";
          link();
        } else if (m.auth === room) {
          s.role = "crew";
          send(s, { ok: true });
        } else s.close();
      } else if (s === host && m.state) {
        for (const c of hub.clients)
          if (c.role === "crew") send(c, { state: m.state });
      } else if (s.role === "crew" && m.action)
        send(host, { action: m.action });
    } catch {
      s.close();
    }
  });
});
server.listen(4331, "127.0.0.1", () =>
  console.log("Brücke", local + "/#host-" + key),
);
let delay;
watch("public", { recursive: true }, () => {
  clearTimeout(delay);
  delay = setTimeout(() => {
    for (const c of hub.clients) if (c.role) send(c, { reload: true });
  }, 350);
});
if (process.argv.includes("--online")) {
  const tunnel = spawn(process.env.CLOUDFLARED || "cloudflared", [
    "tunnel",
    "--url",
    local,
    "--protocol",
    "http2",
    "--no-autoupdate",
  ]);
  tunnel.on("error", console.error);
  tunnel.stderr.on("data", (data) => {
    const url = String(data).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (url) {
      origin = url[0];
      console.log("Tunnel", origin);
      link();
    }
    if (String(data).includes("ERR")) console.error(String(data));
  });
  tunnel.on("exit", () => {
    origin = local;
    link();
    console.log("Tunnel beendet");
  });
  for (const sig of ["SIGINT", "SIGTERM"])
    process.on(sig, () => {
      tunnel.kill();
      process.exit();
    });
}
