import { useState } from "react";

export function useLiftedPreferences() {

  // Cerinta 1 - Initializarea preferintelor de lectura
  const [preferences, setPreferences] = useState({
    compact: false,
    fontSize: 16
  });

  // Cerinta 2 - Comutarea aspectului
  function toggleLayout() {
    setPreferences((current) => ({
      ...current,
      compact: !current.compact
    }));
  }

  // Cerinta 3 - Validarea si modificarea dimensiunii textului
  function setFontSize(value) {
    if (![16, 20, 24].includes(value)) {
      return;
    }

    setPreferences((current) => ({
      ...current,
      fontSize: value
    }));
  }

  // Cerinta 4 - Resetarea preferintelor
  function reset() {
    setPreferences({
      compact: false,
      fontSize: 16
    });
  }

  // Cerinta 5 - Expunerea preferintelor si a callback-urilor
  return {
    preferences,
    toggleLayout,
    setFontSize,
    reset
  };
}