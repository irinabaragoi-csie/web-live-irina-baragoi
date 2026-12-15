import { Op, fn, col, where } from "sequelize";

// Clasa de eroare furnizata de profesor.
export class QueryValidationError extends Error {
  constructor(parameter) {
    super(`Parametru de interogare invalid: ${parameter}`);
    this.name = "QueryValidationError";
    this.code = "invalid_query";
  }
}

// Cerinta 1: validam si construim optiunile Sequelize.
export function buildNoteQuery(query = {}) {
  const allowedParams = [
    "owner",
    "archived",
    "search",
    "sort",
    "fields",
  ];

  // Respingem parametrii necunoscuti sau repetati.
  for (const [parameter, value] of Object.entries(query)) {
    if (
      !allowedParams.includes(parameter) ||
      typeof value !== "string"
    ) {
      throw new QueryValidationError(parameter);
    }
  }

  const options = {};
  const conditions = [];

  // Cerinta 2: filtrare exacta dupa proprietar.
  if (Object.hasOwn(query, "owner")) {
    const owner = query.owner.trim();

    if (owner === "") {
      throw new QueryValidationError("owner");
    }

    conditions.push({ owner });
  }

  // Cerinta 3: filtrare dupa starea archived.
  if (Object.hasOwn(query, "archived")) {
    if (
      query.archived !== "true" &&
      query.archived !== "false"
    ) {
      throw new QueryValidationError("archived");
    }

    conditions.push({
      archived: query.archived === "true",
    });
  }

  // Cerinta 4: cautare fara diferentierea literelor.
  if (Object.hasOwn(query, "search")) {
    const search = query.search.trim();

    if (search === "") {
      throw new QueryValidationError("search");
    }

    // INSTR cauta subsecventa literal.
    // Astfel, % si _ nu devin wildcard-uri SQL.
    conditions.push(
      where(
        fn(
          "INSTR",
          fn("LOWER", col("title")),
          search.toLowerCase()
        ),
        { [Op.gt]: 0 }
      )
    );
  }

  // Combinam filtrele prin AND, numai daca exista.
  if (conditions.length > 0) {
    options.where = {
      [Op.and]: conditions,
    };
  }

  // Cerinta 5: sortare determinista.
  // ID-ul departajeaza inregistrarile cu valori egale.
  const allowedSorts = {
    updated_desc: [["updatedAt", "DESC"], ["id", "ASC"]],
    updated_asc: [["updatedAt", "ASC"], ["id", "ASC"]],
    title_asc: [["title", "ASC"], ["id", "ASC"]],
  };

  const sort = Object.hasOwn(query, "sort")
    ? query.sort
    : "updated_desc";

  if (!Object.hasOwn(allowedSorts, sort)) {
    throw new QueryValidationError("sort");
  }

  options.order = allowedSorts[sort];

  // Cerinta 6: selectia campurilor returnate.
  if (Object.hasOwn(query, "fields")) {
    const allowedFields = [
      "title",
      "owner",
      "archived",
      "updatedAt",
    ];

    const fields = query.fields
      .split(",")
      .map((field) => field.trim());

    // Respingem campuri invalide, goale sau duplicate.
    if (
      fields.some((field) => !allowedFields.includes(field)) ||
      new Set(fields).size !== fields.length
    ) {
      throw new QueryValidationError("fields");
    }

    // ID-ul este inclus obligatoriu.
    options.attributes = ["id", ...fields];
  }

  // Returnam un obiect nou, fara modificarea cererii.
  return options;
}
