export function memberLiveKitIdentity(userId: string) {
  return `member:${userId}`;
}

export function guestLiveKitIdentity(guestRowId: string) {
  return `guest:${guestRowId}`;
}

export function parseLiveKitIdentity(identity: string): { type: "member" | "guest"; id: string } | null {
  if (identity.startsWith("member:")) {
    return { type: "member", id: identity.slice("member:".length) };
  }
  if (identity.startsWith("guest:")) {
    return { type: "guest", id: identity.slice("guest:".length) };
  }
  return null;
}