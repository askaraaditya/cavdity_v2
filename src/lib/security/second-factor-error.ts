import { CredentialsSignin } from "next-auth";

/**
 * Errors the Credentials `authorize` callback throws so the sign-in form can
 * tell "ask for the authenticator code" and "wait a while" apart from a plain
 * wrong password. Each carries a stable `code`, which Auth.js passes through to
 * the server action that called `signIn`.
 */

export const SECOND_FACTOR_REQUIRED_CODE = "second_factor_required";
export const TOO_MANY_ATTEMPTS_CODE = "too_many_attempts";

/** The password was right and the account has two-step sign-in: a code is needed. */
export class SecondFactorRequired extends CredentialsSignin {
  code = SECOND_FACTOR_REQUIRED_CODE;
}

/** Too many attempts for this address or account in the current window. */
export class TooManyAttempts extends CredentialsSignin {
  code = TOO_MANY_ATTEMPTS_CODE;
}
