import http from "node:http";
import sharp from "sharp";

const PORT = Number(process.env.STUB_PORT ?? 4010);
const CROSS = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#FFFFFF"/><rect x="482" y="150" width="60" height="724" fill="#000000"/><rect x="150" y="482" width="724" height="60" fill="#000000"/></svg>`;

const png = await sharp(Buffer.from(CROSS)).png().toBuffer();
const payload = JSON.stringify({ data: [{ b64_json: png.toString("base64") }] });

const server = http.createServer((request, response) => {
  if (request.method !== "POST") {
    response.writeHead(405, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ error: "solo POST" }));
    return;
  }
  request.resume();
  request.on("end", () => {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(payload);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[recraft-stub] escuchando en http://127.0.0.1:${PORT}`);
});
