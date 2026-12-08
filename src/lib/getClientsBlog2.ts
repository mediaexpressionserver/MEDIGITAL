// src/lib/getClientsBlog2.ts
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function getClientsBlog2() {
  const { data, error } = await supabaseAdmin
    .from("clients_blog2")
    .select("*");

  if (error) {
    console.error(error);
    return [];
  }

  return data ?? [];
}

export async function getClientBlog2BySlug(slug: string) {
  const { data, error } = await supabaseAdmin
    .from("clients_blog2")
    .select("*")
    .eq("blog2_slug", slug)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("getClientBlog2BySlug error:", error);
    return null;
  }

  return data ?? null;
}
