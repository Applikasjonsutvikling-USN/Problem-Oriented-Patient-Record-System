import { createServer } from "node:http";
import { readFileSync } from "node:fs";

// React 19 bruker CommonJS. Gjør de installerte React-modulene
// tilgjengelige for nettleseren som én vanlig JavaScript-modul.
const libraries = [
  ["react", "react/cjs/react.production.js"],
  ["scheduler", "scheduler/cjs/scheduler.production.js"],
  ["react-dom", "react-dom/cjs/react-dom.production.js"],
  ["react/jsx-runtime", "react/cjs/react-jsx-runtime.production.js"],
  ["react-dom/client", "react-dom/cjs/react-dom-client.production.js"]
];

let react = "const modules = {};\nconst require = name => modules[name];\n";
for (const [name, file] of libraries) {
  const code = readFileSync(new URL("node_modules/" + file, import.meta.url), "utf8");
  react += "(function(exports, require) {\n" + code + "\n})(modules[" +
    JSON.stringify(name) + "] = {}, require);\n";
}
react += 'export const { useState } = modules["react"];\n';
react += 'export const { jsx, jsxs, Fragment } = modules["react/jsx-runtime"];\n';
react += 'export const { createRoot } = modules["react-dom/client"];\n';

// Bare statiske frontendfiler. Ingen database, API eller backendlogikk.
const files = {
  "/": ["index.html", "text/html"],
  "/index.html": ["index.html", "text/html"],
  "/style.css": ["src/style.css", "text/css"],
  "/kontrollrapport.txt": ["public/kontrollrapport.txt", "text/plain"],
  "/rontgen.svg": ["public/rontgen.svg", "image/svg+xml"]
};
for (const file of ["main", "App", "Journal", "Admin", "data"]) {
  files["/dist/" + file + ".js"] = ["dist/" + file + ".js", "text/javascript"];
}

createServer((req, res) => {
  const url = req.url.split("?")[0];

  if (url === "/react.js") {
    res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
    return res.end(react);
  }

  const file = files[url];
  if (!file || !["GET", "HEAD"].includes(req.method)) {
    res.writeHead(404);
    return res.end("Fant ikke siden");
  }

  try {
    const content = readFileSync(new URL(file[0], import.meta.url));
    res.writeHead(200, { "Content-Type": file[1] + "; charset=utf-8" });
    res.end(req.method === "HEAD" ? undefined : content);
  } catch {
    res.writeHead(404);
    res.end("Fant ikke filen");
  }
}).listen(5173, "127.0.0.1", () => {
  console.log("Journaloversikt: http://127.0.0.1:5173");
});
