import express from "express";
import { extname, resolve, sep } from "node:path";

/*
 * T9 P3 - Documentarea depanarii
 *
 * Defect reprodus
 * Am eliminat temporar verificarea extensiei
 * fisierelor din politica de fallback SPA.
 *
 * Cererea GET /assets/missing.js cu antetul
 * Accept: text/html a returnat incorect statusul
 * 200 si continut HTML pentru un fisier inexistent.
 *
 * Acest comportament mascheaza erorile 404,
 * ingreuneaza depanarea si poate determina
 * memorarea in cache a unui raspuns nepotrivit.
 *
 * Commit defect
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/aec4dcf92b3ea181f0a0dd77d135147514f39034
 *
 * Commit remediere
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/74e8906cadcc963880feff9874fcbcaf7e2e55dd
 *
 * Remediere
 * Am restabilit verificarea extensiei prin extname.
 * Resursele inexistente cu extensie primesc 404,
 * iar navigarile SPA eligibile primesc index.html.
 *
 * Verificari
 * - Defect experimental - 4/6 teste obiectiv.
 * - Dupa remediere - 6/6 teste obiectiv.
 * - Suita completa - 10/10 teste.
 * - Verificari manuale in browser - 8/8.
 * - Verificari HTTP - 4/4.
 * - Audit complet - 7 vulnerabilitati.
 * - Audit productie - 5 vulnerabilitati.
 *
 * Vulnerabilitatile raportate raman neremediate.
 * Dependentele si clientul compilat au fost
 * pastrate conform restrictiilor proiectului.
 */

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