export function hasLiveKitServerConfig() {
  return Boolean(
    process.env.LIVEKIT_API_KEY &&
      process.env.LIVEKIT_API_SECRET &&
      process.env.NEXT_PUBLIC_LIVEKIT_URL,
  );
}

export function getLiveKitUrl() {
  const url = process.env.NEXT_PUBLIC_LIVEKIT_URL;
  if (!url) throw new Error("Missing NEXT_PUBLIC_LIVEKIT_URL");
  return url;
}

export function getLiveKitApiKey() {
  const key = process.env.LIVEKIT_API_KEY;
  if (!key) throw new Error("Missing LIVEKIT_API_KEY");
  return key;
}

export function getLiveKitApiSecret() {
  const secret = process.env.LIVEKIT_API_SECRET;
  if (!secret) throw new Error("Missing LIVEKIT_API_SECRET");
  return secret;
}