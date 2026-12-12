/**
 * The rules for an admin password. Length is what protects a password, so the
 * policy asks for length and rejects the passwords people reach for first,
 * instead of forcing symbols that lead to "Password1!". The upper bound is
 * bcrypt's: it ignores everything after 72 bytes, so a longer password would
 * silently be a shorter one.
 */

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72;
const MIN_DISTINCT_CHARACTERS = 6;
const MIN_EMAIL_PART_LENGTH = 4;

const COMMON_PASSWORDS: readonly string[] = [
  "password1234",
  "password12345",
  "123456789012",
  "1234567890123",
  "qwertyuiop12",
  "qwerty123456",
  "admin1234567",
  "administrator",
  "iloveyou1234",
  "letmein12345",
  "welcome12345",
  "changeme1234",
  "passw0rd1234",
];

export interface PasswordContext {
  email?: string;
  name?: string;
}

/** An explanation for the first rule the password breaks, or null when it is acceptable. */
export function checkPassword(password: string, context: PasswordContext = {}): string | null {
  if (password.trim().length === 0) return "Enter a password.";
  if ([...password].length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters. A few unrelated words make a long password that is easy to remember.`;
  }
  if (Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    return `Use at most ${PASSWORD_MAX_BYTES} bytes (about ${PASSWORD_MAX_BYTES} plain characters); anything longer would be cut off.`;
  }
  if (new Set(password).size < MIN_DISTINCT_CHARACTERS) {
    return "Use more different characters; this one repeats too much.";
  }
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.some((common) => lower.includes(common))) {
    return "This is one of the most common passwords. Pick something only you would think of.";
  }
  const emailName = context.email?.split("@")[0]?.toLowerCase();
  if (emailName && emailName.length >= MIN_EMAIL_PART_LENGTH && lower.includes(emailName)) {
    return "Do not put your email address inside the password.";
  }
  for (const word of (context.name ?? "").toLowerCase().split(/\s+/)) {
    if (word.length >= MIN_EMAIL_PART_LENGTH && lower.includes(word)) {
      return "Do not put your name inside the password.";
    }
  }
  return null;
}
