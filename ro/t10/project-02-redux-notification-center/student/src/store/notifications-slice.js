import {
  createAsyncThunk,
  createEntityAdapter,
  createSelector,
  createSlice
} from "@reduxjs/toolkit";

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