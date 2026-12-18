import {
  createAsyncThunk,
  createEntityAdapter,
  createSelector,
  createSlice
} from "@reduxjs/toolkit";

/*
 * T10 P2 - Documentarea depanarii
 *
 * Defect reprodus
 * Am eliminat temporar verificarea identificatorului
 * cererii in procesarea unei reimprospatari reusite.
 *
 * Am simulat doua cereri asincrone, finalizand
 * cererea mai noua inaintea celei vechi.
 *
 * Rezultatele experimentului
 * - Cererea noua - notificare citita, contor 0.
 * - Cererea veche - notificare necitita, contor 1.
 * - Datele vechi au suprascris incorect datele noi.
 *
 * Commit defect
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/8559d30a745c2fb03ac5677d186dec39e467822f
 *
 * Commit remediere
 * https://github.com/irinabaragoi-csie/web-live-irina-baragoi/commit/cf3f08a7e2dc0ea8081f0b4bd794628b3b166e4a
 *
 * Remediere
 * Am restabilit compararea identificatorului cererii
 * curente cu action.meta.requestId inainte de
 * actualizarea entitatilor din store.
 *
 * Comparatie cu Unitatea 09
 * In T9 P2 identitatea cererii era gestionata
 * local de componenta React prin useRef.
 * In T10 P2 identitatea cererii este gestionata
 * centralizat in Redux prin refreshRequestId.
 * Ambele mecanisme impiedica publicarea
 * rezultatelor asincrone invechite.
 *
 * Verificari
 * - Defect experimental - 4/5 teste obiectiv.
 * - Dupa remediere - 5/5 teste obiectiv.
 * - Suita completa - 9/9 teste.
 * - Build Vite - reusit.
 * - Verificari manuale in browser - 9/9.
 * - Audit complet - 8 vulnerabilitati.
 * - Audit productie - 2 vulnerabilitati.
 *
 * Vulnerabilitatile raportate raman neremediate.
 * Dependentele furnizate au fost pastrate conform
 * restrictiilor din specificatia proiectului.
 */

// Cerinta 1 - Organizarea dupa ID, de la cea mai noua notificare
export const notificationsAdapter = createEntityAdapter({
  selectId: (item) => item.id,
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt)
});

// Cerinta 2 - Starea initiala pentru fiecare store
function createInitialState() {
  return notificationsAdapter.getInitialState({
    refreshStatus: "idle",
    refreshError: null,
    refreshRequestId: null,
    markById: {}
  });
}

const refreshMessage = "Notificările nu au putut fi reîmprospătate";
const markMessage = "Notificarea nu a putut fi marcată drept citită";

// Cerinta 3 - Incarcarea asincrona a listei
export const refreshNotifications = createAsyncThunk(
  "notifications/refresh",
  async (_, { extra, rejectWithValue }) => {
    try {
      return await extra.notificationsApi.list();
    } catch {
      return rejectWithValue(refreshMessage);
    }
  }
);

// Cerinta 4 - Marcarea unei notificari drept citita
export const markNotificationRead = createAsyncThunk(
  "notifications/markRead",
  async (id, { extra, rejectWithValue }) => {
    try {
      return await extra.notificationsApi.markRead(id);
    } catch {
      return rejectWithValue(markMessage);
    }
  }
);

// Cerinta 5 - Resetarea datelor si a cererilor
const notificationsSlice = createSlice({
  name: "notifications",
  initialState: createInitialState,

  reducers: {
    reset: () => createInitialState()
  },

  extraReducers: (builder) => {
    // Cerinta 6 - Urmarirea celei mai recente cereri
    builder.addCase(refreshNotifications.pending, (state, action) => {
      state.refreshStatus = "loading";
      state.refreshError = null;
      state.refreshRequestId = action.meta.requestId;
    });

    builder.addCase(refreshNotifications.fulfilled, (state, action) => {
      // Ignoram rezultatul unei cereri vechi
      if (state.refreshRequestId !== action.meta.requestId) {
        return;
      }

      notificationsAdapter.setAll(state, action.payload);
      state.refreshStatus = "succeeded";
      state.refreshRequestId = null;
    });

    builder.addCase(refreshNotifications.rejected, (state, action) => {
      if (state.refreshRequestId !== action.meta.requestId) {
        return;
      }

      state.refreshStatus = "failed";
      state.refreshError = action.payload ?? refreshMessage;
      state.refreshRequestId = null;
    });

    // Cerinta 7 - Starea marcarii pentru fiecare ID
    builder.addCase(markNotificationRead.pending, (state, action) => {
      const id = action.meta.arg;

      state.markById[id] = {
        status: "loading",
        error: null,
        requestId: action.meta.requestId
      };
    });

    builder.addCase(markNotificationRead.fulfilled, (state, action) => {
      const id = action.meta.arg;

      if (state.markById[id]?.requestId !== action.meta.requestId) {
        return;
      }

      // Actualizam notificarea numai dupa confirmarea API-ului
      notificationsAdapter.upsertOne(state, action.payload);

      state.markById[id] = {
        status: "succeeded",
        error: null
      };
    });

    builder.addCase(markNotificationRead.rejected, (state, action) => {
      const id = action.meta.arg;

      if (state.markById[id]?.requestId !== action.meta.requestId) {
        return;
      }

      state.markById[id] = {
        status: "failed",
        error: action.payload ?? markMessage
      };
    });
  }
});

// Cerinta 8 - Exportarea reducer-ului si a actiunii de resetare
export const notificationsReducer = notificationsSlice.reducer;
export const resetNotifications = notificationsSlice.actions.reset;

// Cerinta 9 - Selectorii pentru lista si detalii
const selectSlice = (state) => state.notifications;
const selectors = notificationsAdapter.getSelectors(selectSlice);

export const selectNotifications = selectors.selectAll;
export const selectNotificationById = selectors.selectById;

// Cerinta 10 - Calcularea numarului de notificari necitite
export const selectUnreadCount = createSelector(
  [selectNotifications],
  (items) => items.filter((item) => !item.read).length
);

// Cerinta 11 - Selectorii pentru starea cererilor
export const selectRefreshStatus = (state) =>
  selectSlice(state).refreshStatus;

export const selectRefreshError = (state) =>
  selectSlice(state).refreshError;

const idleMark = { status: "idle", error: null };

export function selectMarkStatus(state, id) {
  const marks = selectSlice(state).markById;
  return Object.hasOwn(marks, id) ? marks[id] : idleMark;
}