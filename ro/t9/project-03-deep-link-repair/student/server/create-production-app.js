import express from "express";
import { extname, resolve, sep } from "node:path";

export function createProductionApp({
  clientDirectory,
  apiRouter,
  requestLog = []
}) {
  const app = express();
  const directory = resolve(clientDirectory);
  const assets = resolve(directory, "assets") + sep;

  // Cerinta 1 - Inregistrarea cererilor
  app.use((request, _response, next) => {
    requestLog.push(`request:${request.method} ${request.path}`);
    next();
  });

  // Cerinta 2 - Verificarea starii serverului
  app.get("/health", (_request, response) => {
    requestLog.push("health");
    response.json({ data: { status: "ok" } });
  });

  // Cerinta 3 - Tratarea rutelor API
  app.use("/api", (_request, _response, next) => {
    requestLog.push("api-boundary");
    next();
  }, apiRouter);

  // Cerinta 4 - Livrarea fisierelor statice
  app.use((_request, _response, next) => {
    requestLog.push("static");
    next();
  });

  app.use(express.static(directory, {
    index: false,
    redirect: false,
    setHeaders(response, filePath) {
      if (filePath.startsWith(assets)) {
        response.setHeader(
          "Cache-Control",
          "public, max-age=31536000, immutable"
        );
      }
    }
  }));

  // Cerinta 5 - Selectarea navigarilor React
  app.use((request, response, next) => {
    const validMethod =
      request.method === "GET" || request.method === "HEAD";

    const isApi =
      request.path === "/api" || request.path.startsWith("/api/");

    if (!validMethod || isApi || !request.accepts("html")) {
      return next();
    }

    // Excludem fisierele lipsa care au extensie
    if (extname(request.path) !== "") {
      return next();
    }

    // Cerinta 6 - Livrarea paginii pentru ruta React
    requestLog.push("spa-fallback");

    response.sendFile(resolve(directory, "index.html"), (error) => {
      if (error) {
        next(error);
      }
    });
  });

  // Cerinta 7 - Resurse inexistente
  app.use((_request, response) => {
    requestLog.push("final-404");
    response.status(404).type("text/plain").send("Nu a fost găsit");
  });

  // Cerinta 8 - Tratarea centralizata a erorilor
  app.use((error, _request, response, next) => {
    if (response.headersSent) {
      return next(error);
    }

    requestLog.push("error-500");

    response.status(500).json({
      error: {
        code: "delivery_failed",
        message: "Livrarea clientului a eșuat"
      }
    });
  });

  return app;
}