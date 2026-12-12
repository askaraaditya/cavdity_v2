/**
 * The deployment settings that decide how well the admin is protected, checked
 * and explained for the Security page. Pure: the page reads the environment and
 * the account and passes the plain values in, and nothing here ever receives or
 * returns the secret itself (only whether it is long enough).
 */

export type ConfigCheckStatus = "ok" | "attention";

export interface ConfigCheck {
  id: "secret" | "https" | "admin-email" | "two-step" | "password";
  label: string;
  status: ConfigCheckStatus;
  detail: string;
}

export interface ConfigCheckInput {
  authSecret: string | null;
  authUrl: string | null;
  adminEmail: string | null;
  contactEmail: string;
  totpEnabled: boolean;
  passwordChanged: boolean;
}

export const MIN_AUTH_SECRET_LENGTH = 32;

function isLocalAddress(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1";
  } catch {
    return false;
  }
}

function secretCheck(authSecret: string | null): ConfigCheck {
  if (!authSecret) {
    return { id: "secret", label: "Signing secret", status: "attention", detail: "AUTH_SECRET is not set. Set it to a random value of at least 32 characters." };
  }
  if (authSecret.length < MIN_AUTH_SECRET_LENGTH) {
    return { id: "secret", label: "Signing secret", status: "attention", detail: "AUTH_SECRET is shorter than 32 characters. Generate a longer one with: openssl rand -base64 32" };
  }
  return { id: "secret", label: "Signing secret", status: "ok", detail: "A long random secret signs sign-ins and protects the stored two-step secret." };
}

function addressCheck(authUrl: string | null): ConfigCheck {
  if (!authUrl) {
    return { id: "https", label: "Secure address", status: "attention", detail: "AUTH_URL is not set. Set it to the public https address so session cookies are marked Secure." };
  }
  if (authUrl.toLowerCase().startsWith("https://")) {
    return { id: "https", label: "Secure address", status: "ok", detail: "The admin address uses https, so session cookies are marked Secure." };
  }
  if (isLocalAddress(authUrl)) {
    return { id: "https", label: "Secure address", status: "attention", detail: "AUTH_URL points at a local address. That is fine while you work locally; on the live site it must be the public https address." };
  }
  return { id: "https", label: "Secure address", status: "attention", detail: "AUTH_URL is not an https address. Use https so session cookies are marked Secure." };
}

function emailCheck(adminEmail: string | null, contactEmail: string): ConfigCheck {
  const same = adminEmail !== null && adminEmail.trim().toLowerCase() === contactEmail.trim().toLowerCase();
  return same
    ? { id: "admin-email", label: "Sign-in email", status: "attention", detail: "The email you sign in with is also the public contact email. Use a separate address for signing in, so it is not published on the site." }
    : { id: "admin-email", label: "Sign-in email", status: "ok", detail: "The sign-in email is different from the public contact email." };
}

export function evaluateSecurityConfig(input: ConfigCheckInput): ConfigCheck[] {
  return [
    secretCheck(input.authSecret),
    addressCheck(input.authUrl),
    emailCheck(input.adminEmail, input.contactEmail),
    input.totpEnabled
      ? { id: "two-step", label: "Two-step sign-in", status: "ok", detail: "Signing in needs a code from your authenticator app as well as the password." }
      : { id: "two-step", label: "Two-step sign-in", status: "attention", detail: "Turn on two-step sign-in so a stolen password alone cannot open the admin." },
    input.passwordChanged
      ? { id: "password", label: "Password", status: "ok", detail: "The password was changed after the account was created." }
      : { id: "password", label: "Password", status: "attention", detail: "The password is still the one the account was created with. Change it below." },
  ];
}
