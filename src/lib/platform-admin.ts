export const PLATFORM_ADMIN_EMAIL = "avelinocostabreno@gmail.com";

export function isPlatformAdminEmail(email: unknown): boolean {
  return typeof email === "string" && email.trim().toLowerCase() === PLATFORM_ADMIN_EMAIL;
}
