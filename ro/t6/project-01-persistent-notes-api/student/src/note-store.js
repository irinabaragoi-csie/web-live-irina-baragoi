import { Sequelize, DataTypes } from "sequelize";

// Functia initiala furnizata de profesor.
export function createUnavailableStore() {
  const unavailable = async () => {
    throw new Error("depozitul de notițe nu este implementat");
  };

  return {
    initialize: unavailable,
    list: unavailable,
    findById: unavailable,
    create: unavailable,
    update: unavailable,
    remove: unavailable,
    close: async () => {},
  };
}

export function createNoteStore({ storage, logging = false }) {

  // Cerinta 1: cream conexiunea Sequelize catre SQLite.
  const sequelize = new Sequelize({
    dialect: "sqlite",
    storage,
    logging: logging === true ? console.log : logging,
  });

  // Cerinta 2: definim modelul Note.
  const Note = sequelize.define("Note", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },

    title: {
      type: DataTypes.STRING,
      allowNull: false,

      // Normalizam titlul inaintea validarii si salvarii.
      set(value) {
        this.setDataValue(
          "title",
          typeof value === "string" ? value.trim() : value
        );
      },

      validate: {
        meaningfulTitle(value) {
          if (typeof value !== "string" || value.trim() === "") {
            throw new Error("Titlul trebuie sa contina text");
          }
        },
      },
    },

    body: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: "",
    },

    archived: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  }, {
    tableName: "notes",
    timestamps: true,
  });

  // Cerinta 3: convertim instanta ORM intr-un obiect simplu.
  function toPlain(note) {
    return note.get({ plain: true });
  }

  return {
    // Expunem modelul pentru inspectarea metadatelor.
    Note,

    // Cerinta 4: initializarea si popularea bazei.
    async initialize({ reset = false, seed = [] } = {}) {
      if (reset === true) {
        // Resetarea explicita sterge si recreeaza tabelul.
        await sequelize.sync({ force: true });
      } else {
        // Pornirea normala pastreaza datele existente.
        await sequelize.sync();
      }

      // Populam doar daca tabelul este gol.
      const count = await Note.count();

      if (count === 0 && seed.length > 0) {
        await Note.bulkCreate(seed, { validate: true });
      }
    },

    // Cerinta 5: listam notitele in ordinea ID-urilor.
    async list() {
      const notes = await Note.findAll({
        order: [["id", "ASC"]],
      });

      return notes.map(toPlain);
    },

    // Cerinta 6: cautam o notita dupa ID.
    async findById(id) {
      const note = await Note.findByPk(id);

      return note ? toPlain(note) : null;
    },

    // REMEDIERE: await permite interceptarea erorii in catch.
    async create({ title, body = "", archived = false }) {
      try {
        return await Note.create({
          title,
          body,
          archived,
        }).then((note) => toPlain(note));

      } catch (error) {
        // Verificam daca eroarea ajunge aici.
        console.log("STORE_CATCH:", error.name);
        throw error;
      }
    },

    // Cerinta 8: modificam doar campurile furnizate.
    async update(id, changes = {}) {
      const note = await Note.findByPk(id);

      if (!note) {
        return null;
      }

      const allowedFields = ["title", "body", "archived"];

      for (const field of allowedFields) {
        if (Object.hasOwn(changes, field)) {
          note[field] = changes[field];
        }
      }

      // Asteptam validarea si salvarea efectiva.
      await note.save();

      return toPlain(note);
    },

    // Cerinta 9: stergem si verificam randurile afectate.
    async remove(id) {
      const deleted = await Note.destroy({
        where: { id },
      });

      return deleted === 1;
    },

    // Cerinta 10: inchidem conexiunea catre SQLite.
    async close() {
      await sequelize.close();
    },
  };
}
