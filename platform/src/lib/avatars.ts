const AVATAR_BUCKET = "avatars";

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export const AVATAR_ALLOWED_MIME = Object.keys(MIME_EXT);

export function avatarExtensionForMime(mime: string): string | null {
  return MIME_EXT[mime] ?? null;
}

export function avatarObjectPath(userId: string, mime: string): string | null {
  const ext = avatarExtensionForMime(mime);
  if (!ext) return null;
  return `${userId}/avatar.${ext}`;
}

export function avatarPublicUrl(avatarPath: string | null | undefined): string | null {
  if (!avatarPath) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  const encoded = avatarPath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `${base}/storage/v1/object/public/${AVATAR_BUCKET}/${encoded}`;
}