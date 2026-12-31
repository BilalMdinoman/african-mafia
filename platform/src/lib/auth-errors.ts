type AuthLikeError = { message?: string } | null | undefined;

export function friendlyAuthError(error: AuthLikeError): string {
  const msg = (error?.message ?? "").toLowerCase();
  if (!msg) return "Sign-in failed. Try again.";

  if (msg.includes("invalid login credentials")) {
    return "Email or password is wrong.";
  }
  if (msg.includes("email not confirmed")) {
    return "Confirm your email first, then sign in.";
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (msg.includes("fetch") || msg.includes("network")) {
    return "Network error. Check your connection.";
  }

  return error?.message ?? "Sign-in failed. Try again.";
}