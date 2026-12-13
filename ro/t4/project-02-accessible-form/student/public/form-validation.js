
export function validateEnrollment(input) {
  // Cerinta 1: eliminam spatiile de la inceputul si sfarsitul
  // numelui si adresei de email, fara a modifica inputul original.
  const values = {
    name: typeof input.name === "string" ? input.name.trim() : "",
    email: typeof input.email === "string" ? input.email.trim() : "",
    track: input.track,
    terms: input.terms,
  };

  // Cerinta 2: retinem doar erorile campurilor invalide.
  const errors = {};

  // Cerinta 3: numele este obligatoriu.
  if (!values.name) {
    errors.name = "Enter your name";
  }

  // Cerinta 4: emailul trebuie sa respecte formatul simplificat.
  const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[^\s@.]{2,}$/;

  if (!emailPattern.test(values.email)) {
    errors.email = "Enter a valid email address";
  }

  // Cerinta 5: acceptam doar cele doua optiuni de invatare.
  if (values.track !== "frontend" && values.track !== "backend") {
    errors.track = "Choose a learning track";
  }

  // Cerinta 6: termenii trebuie acceptati explicit.
  if (values.terms !== true) {
    errors.terms = "Accept the lab rules";
  }

  // Cerinta 7: returnam valorile normalizate si erorile.
  return { values, errors };
}

export function handleSubmission(input, ui) {
  // Cerinta 8: validam datele primite.
  const { values, errors } = validateEnrollment(input);

  // Cerinta 9: daca exista erori, le afisam si mutam
  // focusul pe sumar, fara sa trimitem formularul.
  
  if (Object.keys(errors).length > 0) {
  ui.setErrors(errors);

  // EXPERIMENT: dezactivam temporar mutarea focusului.
  // ui.focusSummary();

  return { ok: false, errors };
}

  // Cerinta 10: daca datele sunt valide, stergem erorile.
  ui.setErrors({});

  // Cerinta 11: trimitem o singura data valorile normalizate.
  ui.submit(values);

  return { ok: true, values };
}
