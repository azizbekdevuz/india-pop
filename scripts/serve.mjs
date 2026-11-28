import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const document = await readFile(new URL("../dist/index.html", import.meta.url));
const port = Number(process.env.PORT ?? 4173);
createServer((request, response) => {
  const route = new URL(request.url, "http://localhost").pathname;
  if (!["/", "/index.html"].includes(route)) {
    response.writeHead(404).end();
    return;
  }
  response
    .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
    .end(document);
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
