// src/app/blog2/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/Header";

type ClientBlog2 = {
  id: string;
  clientName: string;
  logoUrl?: string;
  // blog2-specific fields (preferred)
  blog2Title?: string;
  blog2Slug?: string;
  blog2Preview?: string;
  blog2BodyHtml?: string;
  blog2FeatureImageUrl?: string;
  blog2Images?: string[];
  blog2Videos?: string[];
  // fallback / legacy fields (in case API returns only blog1 shapes)
  blogTitle?: string;
  blogSlug?: string;
  blogBodyHtml?: string;
  blogFeatureImageUrl?: string;
  images?: string[];
  createdAt?: string;
  created_at?: string;
};

function stripHtmlToText(html?: string) {
  return String(html ?? "")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?\s*>|<\/(p|div|li|h[1-6])\s*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export default function Blog2ListPage() {
  const [clients, setClients] = useState<ClientBlog2[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    async function fetchClients() {
      setLoading(true);
      try {
        const readRows = async (endpoint: string) => {
          try {
            const res = await fetch(endpoint, { cache: "no-store" });
            if (!res.ok) return [];
            const parsed = await res.json();
            if (Array.isArray(parsed)) return parsed;
            if (Array.isArray(parsed?.clients)) return parsed.clients;
            if (Array.isArray(parsed?.data)) return parsed.data;
            return [];
          } catch {
            return [];
          }
        };

        let data = await readRows("/api/admin/clients_blog2?summary=1");
        if (data.length === 0) data = await readRows("/api/admin/clients");

        // Normalize into ClientBlog2 shape (prefer blog2 fields)
        const normalized: ClientBlog2[] = (data || []).map((item: any, idx: number) => {
          const createdAt = item.created_at ?? item.createdAt ?? "";
          const blog2Images = item.blog2_images ?? item.blog2Images ?? [];
          const images = item.images ?? item.imageUrls ?? [];
          const blogBody = item.blog2_body_html ?? item.blog2BodyHtml ?? item.blog_body_html ?? item.blogBodyHtml;
          return {
            id: String(item.id ?? item._id ?? item.client_id ?? item.clientId ?? item.slug ?? item.blog_slug ?? `tmp-${idx}`),
            clientName: item.client_name ?? item.clientName ?? item.name ?? "",
            logoUrl: item.logo_url ?? item.logoUrl ?? item.logo ?? item.image ?? undefined,
            // prefer blog2 fields
            blog2Title: item.blog2_title ?? item.blog2Title ?? undefined,
            blog2Slug: item.blog2_slug ?? item.blog2Slug ?? undefined,
            blog2Preview: item.blog2_preview ?? stripHtmlToText(blogBody).slice(0, 360),
            blog2FeatureImageUrl:
              item.blog2_feature_image ??
              item.blog2FeatureImage ??
              (Array.isArray(blog2Images) ? blog2Images[0] : undefined) ??
              item.blog_feature_image ??
              item.blogFeatureImage ??
              (Array.isArray(images) ? images[0] : undefined) ??
              undefined,
            // fallback / legacy (if no blog2 present)
            blogTitle: item.blog_title ?? item.blogTitle ?? undefined,
            blogSlug: item.blog_slug ?? item.blogSlug ?? item.slug ?? undefined,
            createdAt,
            created_at: createdAt,
          };
        });

        setClients(normalized);
      } catch (err) {
        console.error("Error fetching blog2 clients:", err);
        setClients([]);
      } finally {
        setLoading(false);
      }
    }
    fetchClients();
  }, []);

  // helper: canonicalize slugs for consistent client-side hrefs
  const canonicalSlug = (s?: string) => {
    if (!s) return "";
    try {
      // try decode if it's encoded already (safe best-effort)
      let val = s;
      try {
        val = decodeURIComponent(s);
      } catch {
        val = s;
      }
      return String(val)
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-") // spaces -> dashes
        .replace(/[^a-z0-9-_]/g, "") // keep letters, numbers, dash, underscore
        .replace(/-+/g, "-") // collapse multiple dashes
        .replace(/^-+|-+$/g, ""); // trim leading/trailing dashes
    } catch {
      return String(s).toLowerCase().trim();
    }
  };

  // Only show items that actually have blog2 data (prefer blog2Title or blog2Slug)
  const blog2Clients = clients.filter((c) => (c.blog2Title && String(c.blog2Title).trim()) || (c.blog2Slug && String(c.blog2Slug).trim()));

  const INITIAL_COUNT = 9;
  const initialPosts = blog2Clients.slice(0, INITIAL_COUNT);
  const remainingPosts = blog2Clients.slice(INITIAL_COUNT);

  const pickImage = (c: ClientBlog2) => c.blog2FeatureImageUrl || null;

  // helper: pick title & slug to link to blog2 page
  const pickTitle = (c: ClientBlog2) => {
    if (c.blog2Title && String(c.blog2Title).trim()) return c.blog2Title;
    if (c.blogTitle && String(c.blogTitle).trim()) return c.blogTitle;
    return "Untitled";
  };
  const pickSlug = (c: ClientBlog2) => {
    if (c.blog2Slug && String(c.blog2Slug).trim()) return c.blog2Slug;
    if (c.blogSlug && String(c.blogSlug).trim()) return c.blogSlug;
    return "";
  };

  const formatDate = (d?: string) => {
    if (!d) return "";
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString();
  };

  // style object that clamps to 5 lines with ellipsis
  const lineClampStyle: React.CSSProperties = {
    display: "-webkit-box",
    WebkitLineClamp: 5,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxHeight: "8.25rem", // approximate (5 lines * ~1.65rem line-height) to avoid layout jumps on non-webkit
  };

  // Render cards as elements so show-all updates do not remount the entire grid.
  function renderBlog2Card(client: ClientBlog2) {
    const title = pickTitle(client);
    const rawSlug = pickSlug(client);
    const slugForHref = canonicalSlug(rawSlug);
    const image = pickImage(client);
    const previewText = client.blog2Preview?.trim() || "No preview available.";

    // if no slug, we skip (calling code ensures)
    return (
      <article key={client.id} className="group bg-white rounded-xl shadow-sm hover:shadow-md overflow-hidden flex flex-col">
        {/* Feature image inside the card */}
        <div className="relative w-full h-64 bg-gray-100 overflow-hidden">
          {image ? (
            <Image
              src={image}
              alt={title}
              fill
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
              className="object-contain transform transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">No image</div>
          )}
        </div>

        <div className="p-6 flex flex-col flex-1">
          {/* Title + arrow */}
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-2xl font-semibold text-gray-900 leading-tight">{title}</h3>

            {/* arrow icon — visible and aligned right */}
            <Link
              href={`/blog2/${encodeURIComponent(slugForHref)}`}
              className="ml-4 inline-flex items-center justify-center p-2 rounded-full text-gray-700 hover:text-black bg-white shadow-sm hover:shadow-md"
              aria-label={`Read ${title}`}
            >
              {/* diagonal arrow (↗) — SVG */}
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5">
                <path fill="currentColor" d="M14 3h7v7h-2V6.414L7.707 18.707l-1.414-1.414L17.586 5H14V3z" />
              </svg>
            </Link>
          </div>

          {/* preview — plain text clamped to ~5 lines */}
          <p
            className="text-sm text-gray-600 mt-3 mb-4"
            style={lineClampStyle}
            title={previewText.length > 200 ? previewText.slice(0, 200) + "…" : previewText}
          >
            {previewText || "No preview available."}
          </p>

          <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200">
                {client.logoUrl ? (
                  <Image src={client.logoUrl} alt={client.clientName || "Author"} width={40} height={40} className="object-contain" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">No Logo</div>
                )}
              </div>
              <div>
                <div className="text-sm font-medium text-gray-900">{client.clientName || "Unknown Author"}</div>
                <div className="text-xs text-gray-500">{formatDate(client.createdAt ?? client.created_at)}</div>
              </div>
            </div>

            <div>
              {/* small read link (text) */}
              <Link href={`/blog2/${encodeURIComponent(slugForHref)}`} className="text-sm text-orange-600 hover:underline">
                Read full Blog
              </Link>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <main
      className="relative min-h-screen w-full bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/images/Blogpagebg.png')" }}
    >
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative z-10 max-w-screen-xl mx-auto px-6 py-16">
        <Header />

        <section className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-3 text-white">Our Clients&apos; Stories — Blog</h1>
          <p className="text-gray-200 max-w-xl mx-auto">Explore how our clients achieved success through MeDigital.</p>
        </section>

        {loading ? (
          <p className="text-center text-white">Loading...</p>
        ) : blog2Clients.length === 0 ? (
          <p className="text-center text-white">No client blogs available.</p>
        ) : (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {initialPosts.map((client) => {
                const slug = pickSlug(client);
                if (!slug) return null;
                return renderBlog2Card(client);
              })}
            </section>

            {remainingPosts.length > 0 && (
              <>
                <div
                  className={`mt-10 transition-all duration-300 ${
                    showAll ? "opacity-100 max-h-[2000px]" : "opacity-0 max-h-0 overflow-hidden"
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {remainingPosts.map((client) => {
                      const slug = pickSlug(client);
                      if (!slug) return null;
                      return renderBlog2Card(client);
                    })}
                  </div>
                </div>

                <div className="text-center mt-10">
                  <button onClick={() => setShowAll((s) => !s)} className="inline-flex items-center gap-2 px-6 py-2 bg-white text-black rounded hover:bg-[#C4C6C8] transition">
                    {showAll ? "Show less" : `Load more (${remainingPosts.length})`}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
