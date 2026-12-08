// src/lib/getClientsBlog.ts
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function getClientsBlog() {
  const { data, error } = await supabaseAdmin
    .from("clients")
    .select("*"); // or restrict fields if you want later

  if (error) {
    console.error("getClientsBlog error:", error);
    return [];
  }

  return data ?? [];
}

export async function getClientBlogBySlug(slug: string) {
  const { data, error } = await supabaseAdmin
    .from("clients")
    .select("*")
    .eq("blog_slug", slug)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("getClientBlogBySlug error:", error);
    return null;
  }

  return data ?? null;
}
