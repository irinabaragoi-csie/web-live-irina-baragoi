import { Router } from "express";
import { InvalidQueryError, JsonRequiredError, RegistrationBodyError } from "./errors.js";

// Păstrează erorile furnizate: ruterul final trebuie să respingă datele invalide
// înaintea apelului serviciului și să lase middleware-ul centralizat să serializeze erorile.
void [InvalidQueryError, JsonRequiredError, RegistrationBodyError];

/*
 * T7 P3 - Documentarea experimentului de idempotenta
 *
 * Compararea contractelor API:
 *
 * Varianta initiala folosea rute bazate pe actiuni.
 * Varianta noua identifica inscrierea prin perechea
 * (sessionId, attendeeId), inclusa in URL.
 *
 * GET:
 * - Listeaza inscrierile unei sesiuni.
 * - Accepta doar filtrele si paginarea documentate.
 * - count reprezinta totalul inainte de paginare.
 *
 * PUT:
 * - Prima cerere creeaza inscrierea: HTTP 201.
 * - Repetarea aceleiasi cereri returneaza HTTP 200.
 * - Nu se creeaza o inscriere suplimentara.
 * - registeredAt ramane neschimbat.
 * - Modificarea ticketType actualizeaza aceeasi resursa.
 *
 * DELETE:
 * - Prima stergere returneaza HTTP 204, fara body.
 * - Repetarea stergerii returneaza tot HTTP 204.
 * - Starea finala este absenta inscrierii.
 *
 * Experiment efectuat:
 * - Am simulat pierderea raspunsului prin ignorarea
 *   primului body, fara intreruperea conexiunii.
 * - Am repetat PUT cu aceleasi date.
 * - Am verificat o singura inscriere si aceeasi data.
 * - Am repetat DELETE si verificat absenta inscrierii.
 * - Am verificat count pentru o pagina limitata.
 *
 * Dovezi GitHub:
 *
 * Implementarea rutelor si a contractelor HTTP:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/73e7e180b4aaac33d7ce9c468eae50de797953b4
 *
 * Documentarea experimentului de idempotenta:
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/50836f763c6557d703a819b0feaca93e278f7730
 *
 * 
 * Rezultate:
 * - Teste automate: 8/8.
 * - Verificari HTTP suplimentare: 7/7.
 *
 * URL-urile imbricate sunt utile cand inscrierea este
 * gestionata in contextul unei sesiuni. Nu sunt insa
 * obligatoriu superioare unei resurse independente
 * pentru orice aplicatie.
 */

// Cerinta 1: construim ruterul cu acces la sessionId.
export function createRegistrationRouter({ service }) {
  const router = Router({ mergeParams: true });

  // Cerinta 2: listam inscrierile unei sesiuni.
  router.get("/", async (request, response) => {

    // Cerinta 3: acceptam doar parametrii cunoscuti.
    const allowedParams = ["ticketType", "limit", "offset"];

    for (const [parameter, value] of Object.entries(request.query)) {
      if (
        !allowedParams.includes(parameter) ||
        typeof value !== "string"
      ) {
        throw new InvalidQueryError();
      }
    }

    // Cerinta 4: validam filtrul pentru tipul biletului.
    const ticketType = request.query.ticketType;

    const allowedTickets = [
      "standard",
      "student",
      "speaker",
    ];

    if (
      ticketType !== undefined &&
      !allowedTickets.includes(ticketType)
    ) {
      throw new InvalidQueryError();
    }

    // Cerinta 5: validam numerele zecimale.
    // Nu acceptam valori negative, fractii sau zerouri initiale.
    function parseInteger(value, defaultValue, min, max) {
      if (value === undefined) {
        return defaultValue;
      }

      if (!/^(0|[1-9]\d*)$/.test(value)) {
        throw new InvalidQueryError();
      }

      const number = Number(value);

      if (
        !Number.isSafeInteger(number) ||
        number < min ||
        number > max
      ) {
        throw new InvalidQueryError();
      }

      return number;
    }

    // Cerinta 6: valorile implicite pentru paginare.
    const limit = parseInteger(request.query.limit, 20, 1, 50);

    const offset = parseInteger(
      request.query.offset,
      0,
      0,
      Number.MAX_SAFE_INTEGER
    );

    // Cerinta 7: apelam serviciul cu identitatea din URL.
    const result = await service.list({
      sessionId: request.params.sessionId,
      ticketType,
      limit,
      offset,
    });

    // Cerinta 8: returnam formatul public cerut.
    response.json({
      data: result.data,
      page: {
        limit,
        offset,
        count: result.count,
      },
    });
  });

  
// Cerinta 9: cream sau actualizam inscrierea prin PUT.
router.put("/:attendeeId", async (request, response) => {

  // Cerinta 10: acceptam doar continut JSON.
  if (!request.is("application/json")) {
    throw new JsonRequiredError();
  }

  const body = request.body;

  // Cerinta 11: body-ul trebuie sa contina exact
  // proprietatea ticketType, cu o valoare permisa.
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).length !== 1 ||
    !["standard", "student", "speaker"].includes(body.ticketType)
  ) {
    throw new RegistrationBodyError();
  }

  // Cerinta 12: identitatea vine numai din URL.
  const sessionId = request.params.sessionId;
  const attendeeId = request.params.attendeeId;

  // Cerinta 13: apelam serviciul furnizat de profesor.
  const result = await service.put({
    sessionId,
    attendeeId,
    ticketType: body.ticketType,
  });

  // Cerinta 14: o inscriere noua returneaza 201
  // si adresa resursei create.
  if (result.outcome === "created") {
    return response
      .status(201)
      .location(
        `/api/sessions/${sessionId}/registrations/${attendeeId}`
      )
      .json({
        data: result.registration,
      });
  }

  // Cerinta 15: repetarea sau actualizarea
  // unei inscrieri existente returneaza 200.
  return response.status(200).json({
    data: result.registration,
  });
});


// Cerinta 16: stergem inscrierea prin DELETE.
router.delete("/:attendeeId", async (request, response) => {

  // Cerinta 17: identitatea vine exclusiv din URL.
  const sessionId = request.params.sessionId;
  const attendeeId = request.params.attendeeId;

  // Cerinta 18: apelam serviciul furnizat.
  // Acesta verifica existenta sesiunii si participantului.
  await service.remove({
    sessionId,
    attendeeId,
  });

  // Cerinta 19: returnam 204 fara body.
  // Rezultatul este identic daca inscrierea
  // a fost stearsa sau era deja absenta.
  return response.status(204).end();
});

  return router;
}