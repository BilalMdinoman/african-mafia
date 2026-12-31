import {
  AVATAR_ALLOWED_MIME,
  AVATAR_MAX_BYTES,
  avatarObjectPath,
  avatarPublicUrl,
} from "@/lib/avatars";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const AVATAR_BUCKET = "avatars";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const entry = formData.get("file");
  if (!(entry instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  if (!AVATAR_ALLOWED_MIME.includes(entry.type)) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
  }
  if (entry.size > AVATAR_MAX_BYTES) {
    return NextResponse.json({ error: "Image must be 5 MB or smaller" }, { status: 400 });
  }

  const objectPath = avatarObjectPath(user.id, entry.type);
  if (!objectPath) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
  }

  const bytes = Buffer.from(await entry.arrayBuffer());

  const { error: uploadError } = await supabase.storage.from(AVATAR_BUCKET).upload(objectPath, bytes, {
    contentType: entry.type,
    upsert: true,
  });

  if (uploadError) {
    const hint =
      uploadError.message.toLowerCase().includes("bucket") ||
      uploadError.message.toLowerCase().includes("not found")
        ? " Avatars storage is not provisioned — run migration 004_avatars_storage.sql on Supabase."
        : "";
    return NextResponse.json({ error: uploadError.message + hint }, { status: 400 });
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ avatar_path: objectPath })
    .eq("id", user.id);

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 400 });
  }

  const avatarUrl = avatarPublicUrl(objectPath);
  return NextResponse.json({ ok: true, avatarPath: objectPath, avatarUrl });
}

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  const path = profile?.avatar_path as string | null | undefined;
  if (path) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
  }

  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}