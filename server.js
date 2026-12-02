const http = require("http");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 8080;
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("SOLB Mabar Relay OK");
});

const wss = new WebSocketServer({ server });
const rooms = new Map();

wss.on("connection", (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const code = (url.searchParams.get("room") || "").trim().toUpperCase().slice(0, 4);
  if (!code) {
    ws.close();
    return;
  }

  if (!rooms.has(code)) rooms.set(code, new Set());
  rooms.get(code).add(ws);

  ws.on("message", (raw) => {
    const peers = rooms.get(code);
    if (!peers) return;
    for (const client of peers) {
      if (client !== ws && client.readyState === 1) {
        client.send(raw.toString());
      }
    }
  });

  ws.on("close", () => {
    const peers = rooms.get(code);
    if (!peers) return;
    peers.delete(ws);
    if (peers.size === 0) rooms.delete(code);
  });
});

server.listen(PORT, () => {
  console.log(`Relay running on port ${PORT}`);
});
