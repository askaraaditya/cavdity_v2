import { createRateLimiter } from "@/lib/rate-limit";

/**
 * Brute-force limits for sign-in. They live in the Auth.js `authorize`
 * callback, not only in the form's server action, because the Auth.js route
 * (/api/auth/callback/credentials) can be called directly and would otherwise
 * skip the action's limiter.
 *
 * Four independent windows, so one cannot be used to dodge another:
 * - per email and address together: blocks guessing from one machine;
 * - per address: blocks one machine trying many accounts;
 * - per email: a high ceiling that still stops guessing spread over many addresses;
 * - per account for authenticator codes, which only starts counting once the
 *   password was right, so a stranger cannot lock the owner out with it;
 * - per account for the "type your current password" step of the Security page,
 *   so a hijacked session cannot be used to guess the password.
 *
 * State is in memory, per server instance, like the other limiters (see
 * src/lib/rate-limit.ts); a multi-instance deployment needs a shared store behind
 * the same `check()` interface.
 */

const WINDOW_MS = 15 * 60_000;
const PAIR_MAX = 10;
const ADDRESS_MAX = 40;
const EMAIL_MAX = 60;
const SECOND_FACTOR_MAX = 5;
const PASSWORD_CHECK_MAX = 8;

function createLoginGuard() {
  const perPair = createRateLimiter({ windowMs: WINDOW_MS, max: PAIR_MAX });
  const perAddress = createRateLimiter({ windowMs: WINDOW_MS, max: ADDRESS_MAX });
  const perEmail = createRateLimiter({ windowMs: WINDOW_MS, max: EMAIL_MAX });
  const perAccountCode = createRateLimiter({ windowMs: WINDOW_MS, max: SECOND_FACTOR_MAX });
  const perAccountPassword = createRateLimiter({ windowMs: WINDOW_MS, max: PASSWORD_CHECK_MAX });

  return {
    /** Records one sign-in attempt and returns true when any window is over its limit. */
    isBlocked(email: string, ip: string): boolean {
      const normalized = email.trim().toLowerCase();
      const results = [perPair.check(`${normalized}|${ip}`), perAddress.check(ip), perEmail.check(normalized)];
      return results.some(Boolean);
    },
    /** Records one authenticator or recovery code attempt for an account; true when over the limit. */
    isSecondFactorBlocked(userId: string): boolean {
      return perAccountCode.check(userId);
    },
    /** Records one "confirm with your password" attempt on the Security page; true when over the limit. */
    isPasswordCheckBlocked(userId: string): boolean {
      return perAccountPassword.check(userId);
    },
  };
}

declare global {
  var __loginGuard: ReturnType<typeof createLoginGuard> | undefined;
}

/** One guard per process, even if the route bundles load this module more than once. */
export const loginGuard = (globalThis.__loginGuard ??= createLoginGuard());
