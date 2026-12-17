export type AuthFieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: AuthFieldErrors;
};

export const INITIAL_AUTH_STATE: AuthActionState = {
  status: "idle",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export function normalizeEmail(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function normalizeText(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export function getStringValue(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value : "";
}

export function validateEmail(email: string): string | undefined {
  if (!email) {
    return "Inserisci il tuo indirizzo email.";
  }
  if (!EMAIL_REGEX.test(email)) {
    return "Inserisci un indirizzo email valido.";
  }
  return undefined;
}

export function validateLoginInput(input: {
  email: string;
  password: string;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};

  const emailError = validateEmail(input.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (!input.password) {
    errors.password = "Inserisci la tua password.";
  }

  return errors;
}

export function validateRegisterInput(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};

  if (!input.fullName || input.fullName.length < 2) {
    errors.fullName = "Inserisci il tuo nome e cognome (almeno 2 caratteri).";
  }

  const emailError = validateEmail(input.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (!input.password) {
    errors.password = "Inserisci una password.";
  } else if (input.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `La password deve contenere almeno ${MIN_PASSWORD_LENGTH} caratteri.`;
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = "Conferma la tua password.";
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = "Le password non corrispondono.";
  }

  return errors;
}

export function validateForgotPasswordInput(input: {
  email: string;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};

  const emailError = validateEmail(input.email);
  if (emailError) {
    errors.email = emailError;
  }

  return errors;
}

export function validateResetPasswordInput(input: {
  password: string;
  confirmPassword: string;
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {};

  if (!input.password) {
    errors.password = "Inserisci la nuova password.";
  } else if (input.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `La password deve contenere almeno ${MIN_PASSWORD_LENGTH} caratteri.`;
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = "Conferma la nuova password.";
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = "Le password non corrispondono.";
  }

  return errors;
}

export function hasFieldErrors(errors: AuthFieldErrors): boolean {
  return Object.values(errors).some(Boolean);
}

export function mapSupabaseAuthError(message: string): string {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Email o password non validi.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Conferma il tuo indirizzo email prima di accedere.";
  }
  if (normalized.includes("user already registered")) {
    return "Esiste già un account registrato con questa email.";
  }
  if (normalized.includes("password should be at least")) {
    return `La password deve contenere almeno ${MIN_PASSWORD_LENGTH} caratteri.`;
  }
  if (normalized.includes("new password should be different")) {
    return "La nuova password deve essere diversa da quella attuale.";
  }
  if (
    normalized.includes("rate limit") ||
    normalized.includes("too many requests") ||
    normalized.includes("for security purposes")
  ) {
    return "Troppi tentativi effettuati. Attendi qualche istante e riprova.";
  }
  if (normalized.includes("invalid email")) {
    return "L'indirizzo email inserito non è valido.";
  }

  return "Si è verificato un errore durante l'operazione. Riprova.";
}
