import { serve } from "bun";
import index from "./index.html";

const production = process.env.NODE_ENV === "production";
const apiOrigin = process.env.SWARA_API_ORIGIN?.trim();
if (production && !apiOrigin) throw new Error("Set SWARA_API_ORIGIN to the deployed API origin.");
const upstreamOrigin = new URL(apiOrigin || "http://127.0.0.1:5000");
if (!["http:", "https:"].includes(upstreamOrigin.protocol) || upstreamOrigin.username || upstreamOrigin.password || upstreamOrigin.href !== `${upstreamOrigin.origin}/`) {
  throw new Error("SWARA_API_ORIGIN must be an HTTP(S) origin without a path or credentials.");
}

const builtIndex = Bun.file("dist/index.html");
if (production && !await builtIndex.exists()) throw new Error("Build the Client with bun run build before starting it.");
const builtAssets = production ? Object.fromEntries(
  [...new Bun.Glob("*").scanSync({ cwd: "dist", onlyFiles: true })]
    .filter(file => file !== "index.html")
    .map(file => [`/${file}`, () => new Response(Bun.file(`dist/${file}`))]),
) : {};
const appApi = /^\/api\/(?:auth\/(?:login|register|profile|language)|character\/(?:spanish|japanese)\/(?:history|message|new-conversation)|dashboard\/(?:spanish|japanese))$/;
const readingApi = /^\/api\/reading\/(?:(?:articles|current|next|stats)\/(?:spanish|japanese)|(?:article|start|complete)\/[a-f\d]{24})$/i;
const notesApi = /^\/api\/notes(?:\/[a-f\d]{24}(?:\/star)?)?$/i;

const server = serve({
  hostname: "0.0.0.0",
  routes: {
    ...builtAssets,
    "/healthz": () => Response.json({ status: "ok" }),
    "/Characters/Maria.vrm": () => new Response(Bun.file(new URL("../Characters/Maria.vrm", import.meta.url))),
    "/Characters/Akira.vrm": () => new Response(Bun.file(new URL("../Characters/Akira.vrm", import.meta.url))),
    "/api/*": async (req, server) => {
      const url = new URL(req.url);
      if (!appApi.test(url.pathname) && !readingApi.test(url.pathname) && !notesApi.test(url.pathname)) {
        return Response.json({ message: "API route not found." }, { status: 404 });
      }
      const target = new URL(upstreamOrigin);
      target.pathname = url.pathname;
      target.search = url.search;
      const headers = new Headers();
      for (const name of ["Authorization", "Content-Type", "Accept"]) {
        const value = req.headers.get(name);
        if (value) headers.set(name, value);
      }
      server.timeout(req, 90);
      try {
        const upstream = await fetch(target, {
          method: req.method, headers, body: req.body, signal: req.signal, redirect: "error"
        });
        const responseHeaders = new Headers();
        for (const name of ["Content-Type", "Cache-Control", "X-Accel-Buffering", "Retry-After"]) {
          const value = upstream.headers.get(name);
          if (value) responseHeaders.set(name, value);
        }
        return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
      } catch {
        return Response.json({ message: "Could not reach the SWARA backend. Try again." }, { status: 502 });
      }
    },
    "/*": production ? () => new Response(builtIndex) : index,
  },
  development: !production && { hmr: true, console: true },
});

console.log(`SWARA at ${server.url}`);
