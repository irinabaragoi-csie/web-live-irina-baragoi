import React, { createContext, useContext, useReducer } from "react";

// Cerinta 1 - Contexte separate pentru stare si actiuni
const WorkshopStateContext = createContext(null);
const WorkshopDispatchContext = createContext(null);

// Cerinta 2 - Initializarea independenta a starii
function createInitialState(initialState) {
  return {
    track: initialState?.track ?? "all",
    savedIds: [...new Set(initialState?.savedIds ?? [])],
    search: ""
  };
}

// Cerinta 3 - Gestionarea actiunilor printr-un reducer pur
export function workshopReducer(state, action) {
  switch (action.type) {

    // Selectarea pistei atelierului
        case "search/changed":
      return {
        ...state,
        search: action.search
      };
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