import { DataTypes } from "sequelize";

export function defineReservation(sequelize) {
  return sequelize.define("Reservation", {

    // Cerinta 1: ID intreg, generat automat.
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    // Cerinta 2: cod obligatoriu, unic si valid.
    code: {
      type: DataTypes.STRING(16),
      allowNull: false,
      unique: true,

      // Eliminam spatiile marginale inainte de salvare.
      set(value) {
        this.setDataValue(
          "code",
          typeof value === "string" ? value.trim() : value
        );
      },

      validate: {
        validCode(value) {
          if (
            typeof value !== "string" ||
            !/^[A-Z0-9-]{4,16}$/.test(value)
          ) {
            throw new Error("Codul rezervarii este invalid");
          }
        },
      },
    },

    // Cerinta 3: nume obligatoriu si normalizat.
    guestName: {
      type: DataTypes.STRING,
      allowNull: false,

      set(value) {
        this.setDataValue(
          "guestName",
          typeof value === "string" ? value.trim() : value
        );
      },

      validate: {
        validGuestName(value) {
          if (
            typeof value !== "string" ||
            value.trim() === ""
          ) {
            throw new Error("Numele oaspetelui este invalid");
          }
        },
      },
    },

    // Cerinta 4: intre 1 si 8 locuri, numar intreg.
    seats: {
      type: DataTypes.INTEGER,
      allowNull: false,

      validate: {
        validSeats(value) {
          if (
            typeof value !== "number" ||
            !Number.isInteger(value) ||
            value < 1 ||
            value > 8
          ) {
            throw new Error("Numarul de locuri este invalid");
          }
        },
      },
    },
  }, {
    timestamps: true,
  });
}