import React, { createContext, useContext, useReducer } from "react";

/*
 * T10 P3 - Compararea mecanismelor de stare
 *
 * 1. Varianta cu stare ridicata
 *
 * Componenta LiftedPreferences detine preferintele
 * prin Hook-ul useLiftedPreferences si useState.
 *
 * PreferenceControls primeste prin props:
 * preferences, toggleLayout, setFontSize si reset.
 * Reader primeste preferences si le transmite
 * componentelor ReadingContent si PreferenceSummary.
 *
 * 2. Varianta Context cu reducer
 *
 * PreferencesProvider detine starea prin useReducer.
 * Toolbar, Content si Summary citesc valorile
 * necesare prin Hook-ul usePreferences.
 *
 * Reader nu mai transmite preferintele prin props.
 *
 * 3. Compararea implementarilor
 *
 * Pentru aceasta aplicatie de dimensiuni reduse,
 * varianta cu stare ridicata este mai usor de urmarit,
 * deoarece fluxul datelor este explicit.
 *
 * Daca rezumatul este mutat mai adanc in arbore,
 * varianta din LiftedPreferences.jsx necesita
 * transmiterea preferintelor prin componentele
 * intermediare suplimentare.
 *
 * In ContextPreferences.jsx, Summary poate accesa
 * direct preferintele, atat timp cat ramane
 * in interiorul aceluiasi provider.
 *
 * 4. Comparatie cu Redux din T10 P2
 *
 * In React, useReducer gestioneaza starea componentei
 * care il apeleaza, iar Context distribuie valorile.
 * In Redux, starea apartine unui store separat,
 * actiunile sunt trimise prin dispatch, iar valorile
 * sunt citite prin selectori.
 *
 * 5. Experiment de depanare
 *
 * Am montat temporar doua panouri Context.
 * Am modificat exclusiv al doilea panou,
 * selectand aspectul compact si dimensiunea 24px.
 *
 * Primul panou a ramas cu aspect aerisit si 16px,
 * deoarece fiecare provider detine propria
 * instanta independenta a starii.
 *
 * Resetarea preferintelor a pastrat nota de lectura.
 * Aceasta apartine componentei ReadingContent,
 * fiind gestionata separat prin useState.
 *
 * Verificari
 * - Implementare intermediara - 6/12 teste.
 * - Implementare completa - 12/12 teste.
 * - Build Vite - reusit.
 * - Verificari manuale - 10/10.
 * - Experiment cu doi provideri - 4/4.
 * 
 * - Audit complet - 6 vulnerabilitati.
 * - Audit productie - 0 vulnerabilitati.
 *
 * Dependentele furnizate au fost pastrate conform
 * restrictiilor din specificatia proiectului.
 * 
 */

// Cerinta 1 - Definirea contextului preferintelor
const PreferencesContext = createContext(null);

// Cerinta 2 - Initializarea preferintelor
function createInitialState() {
  return {
    compact: false,
    fontSize: 16
  };
}

// Cerinta 3 - Gestionarea actiunilor printr-un reducer pur
export function preferencesReducer(state, action) {
  switch (action.type) {

    // Comutarea aspectului
    case "layout/toggled":
      return {
        ...state,
        compact: !state.compact
      };

    // Validarea si modificarea dimensiunii textului
    case "font/selected":
      if (![16, 20, 24].includes(action.payload)) {
        return state;
      }

      return {
        ...state,
        fontSize: action.payload
      };

    // Resetarea preferintelor
    case "preferences/reset":
      return createInitialState();

    // Actiunile necunoscute pastreaza starea existenta
    default:
      return state;
  }
}

// Cerinta 4 - Gestionarea independenta a fiecarui provider
export function PreferencesProvider({ children }) {
  const [preferences, dispatch] = useReducer(
    preferencesReducer,
    undefined,
    createInitialState
  );

  // Cerinta 5 - Definirea callback-urilor
  function toggleLayout() {
    dispatch({
      type: "layout/toggled"
    });
  }

  function setFontSize(value) {
    dispatch({
      type: "font/selected",
      payload: value
    });
  }

  function reset() {
    dispatch({
      type: "preferences/reset"
    });
  }

  // Cerinta 6 - Distribuirea preferintelor prin Context
  const value = {
    preferences,
    toggleLayout,
    setFontSize,
    reset
  };

  return (
    <PreferencesContext value={value}>
      {children}
    </PreferencesContext>
  );
}

// Cerinta 7 - Accesarea preferintelor comune
export function usePreferences() {
  const context = useContext(PreferencesContext);

  if (context === null) {
    throw new Error(
      "usePreferences trebuie folosit în interiorul PreferencesProvider"
    );
  }

  return context;
}