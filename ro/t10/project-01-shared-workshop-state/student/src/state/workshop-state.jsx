import React, { createContext, useContext, useReducer } from "react";

/*
 * T10 P1 - Documentarea depanarii
 *
 * Defect reprodus
 * Am mutat temporar textul cautarii in Context,
 * introducand o proprietate si o actiune suplimentara
 * in mecanismul de gestionare a starii comune.
 *
 * Am comparat doua instante independente ale aplicatiei,
 * introducand si stergand trei caractere, apoi salvand
 * o sesiune in fiecare instanta.
 *
 * Rezultatele experimentului
 * - Varianta cu stare locala - 2 valori de Context.
 * - Varianta cu stare comuna - 8 valori de Context.
 * - Diferenta - 6 actualizari suplimentare.
 *
 * Commit defect
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/8f03db72016dc92f40fa6c14468553fec620cada
 *
 * Commit remediere
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/1209acd8b36b1a9d9b698a94f2eb97e7269307c7
 *
 * Remediere
 * Am eliminat centralizarea inutila a cautarii.
 * Provider-ul gestioneaza exclusiv pista selectata
 * si identificatorii sesiunilor salvate.
 *
 * Distanta dintre componente nu justifica singura
 * centralizarea unei valori. Starea trebuie pastrata
 * cat mai aproape de componentele care o utilizeaza.
 *
 * Verificari
 * - Defect experimental - 4/5 teste obiectiv.
 * - Dupa remediere - 5/5 teste obiectiv.
 * - Suita completa - 9/9 teste.
 * - Build Vite - reusit.
 * - Verificari manuale in browser - 10/10.
 * - Audit complet - 6 vulnerabilitati.
 * - Audit productie - 0 vulnerabilitati.
 *
 * Dependentele furnizate au fost pastrate conform
 * restrictiilor din specificatia proiectului.
 */

// Cerinta 1 - Contexte separate pentru stare si actiuni
const WorkshopStateContext = createContext(null);
const WorkshopDispatchContext = createContext(null);

// Cerinta 2 - Initializarea independenta a starii
function createInitialState(initialState) {
  return {
    track: initialState?.track ?? "all",
    savedIds: [...new Set(initialState?.savedIds ?? [])]
  };
}

// Cerinta 3 - Gestionarea actiunilor printr-un reducer pur
export function workshopReducer(state, action) {
  switch (action.type) {

    // Selectarea pistei atelierului
    case "track/selected":
      return {
        ...state,
        track: action.track
      };

    // Salvarea sau eliminarea unei sesiuni
    case "session/toggled": {
      const saved = state.savedIds.includes(action.id);

      const savedIds = saved
        ? state.savedIds.filter((id) => id !== action.id)
        : [...state.savedIds, action.id];

      return {
        ...state,
        savedIds
      };
    }

    // Stergerea tuturor salvarilor
    case "saved/cleared":
      return {
        ...state,
        savedIds: []
      };

    // Cerinta 4 - Tratarea actiunilor necunoscute
    default:
      throw new Error("Acțiune neacceptată a atelierului");
  }
}

// Cerinta 5 - Furnizarea starii comune
export function WorkshopProvider({ children, initialState }) {
  const [state, dispatch] = useReducer(
    workshopReducer,
    initialState,
    createInitialState
  );

  return (
    <WorkshopStateContext value={state}>
      <WorkshopDispatchContext value={dispatch}>
        {children}
      </WorkshopDispatchContext>
    </WorkshopStateContext>
  );
}

// Cerinta 6 - Accesarea starii comune
export function useWorkshopState() {
  const state = useContext(WorkshopStateContext);

  if (state === null) {
    throw new Error(
      "useWorkshopState trebuie folosit în interiorul WorkshopProvider"
    );
  }

  return state;
}

// Cerinta 7 - Accesarea functiei de actualizare
export function useWorkshopDispatch() {
  const dispatch = useContext(WorkshopDispatchContext);

  if (dispatch === null) {
    throw new Error(
      "useWorkshopDispatch trebuie folosit în interiorul WorkshopProvider"
    );
  }

  return dispatch;
}