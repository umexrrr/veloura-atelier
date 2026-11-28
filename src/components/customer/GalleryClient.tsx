"use client";

import Image from "next/image";
import { Camera, Maximize2, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { GalleryItem } from "@/lib/types";
import { GALLERY_CATEGORIES } from "@/lib/utils";

export function GalleryClient({
  items,
  instagramHandle,
  instagramUrl,
}: {
  items: GalleryItem[];
  instagramHandle: string;
  instagramUrl: string;
}) {
  const [category, setCategory] = useState<string>("All");
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [comparePos, setComparePos] = useState<number>(50);

  const filtered = useMemo(
    () =>
      category === "All"
        ? items
        : items.filter((item) => item.category === category),
    [items, category]
  );

  const beforeAfterItem = useMemo(
    () => items.find((i) => Boolean(i.beforeImageUrl)),
    [items]
  );

  return (
    <div className="space-y-12">
      {/* Interactive Before & After Comparison */}
      {beforeAfterItem && beforeAfterItem.beforeImageUrl && (
        <div className="grid gap-6 rounded-3xl border border-[#D8B6A7] bg-white p-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 lg:col-span-5">
            <span className="rounded-full bg-[#E8C8C4]/60 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#3B2A24]">
              Before &amp; After Studio Comparison
            </span>
            <h2 className="font-display text-3xl font-medium">
              {beforeAfterItem.title}
            </h2>
            <p className="text-xs leading-relaxed text-[#806F63]">
              {beforeAfterItem.caption}
            </p>
            <div className="pt-2">
              <label className="mb-1 block text-[11px] font-semibold text-[#806F63]">
                Slide to compare Before ({100 - comparePos}%) / After ({comparePos}%)
              </label>
              <input
                type="range"
                min={5}
                max={95}
                value={comparePos}
                onChange={(e) => setComparePos(Number(e.target.value))}
                className="w-full accent-[#3B2A24]"
              />
            </div>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E5D9CA] lg:col-span-7">
            <Image
              src={beforeAfterItem.imageUrl}
              alt="After transformation"
              fill
              className="object-cover"
            />
            <div
              className="absolute inset-y-0 left-0 overflow-hidden"
              style={{ width: `${comparePos}%` }}
            >
              <div className="relative h-full w-full min-w-[600px]">
                <Image
                  src={beforeAfterItem.beforeImageUrl}
                  alt="Before transformation"
                  fill
                  className="object-cover"
                />
              </div>
            </div>
            <div
              className="absolute inset-y-0 w-0.5 bg-white shadow"
              style={{ left: `${comparePos}%` }}
            />
            <span className="absolute left-3 top-3 rounded-full bg-[#3B2A24]/85 px-2.5 py-1 text-[10px] font-semibold text-[#F7F1E8]">
              Before
            </span>
            <span className="absolute right-3 top-3 rounded-full bg-[#C8A77B] px-2.5 py-1 text-[10px] font-semibold text-[#3B2A24]">
              After
            </span>
          </div>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {["All", ...GALLERY_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? "bg-[#3B2A24] text-[#F7F1E8]"
                  : "border border-[#E5D9CA] bg-white text-[#806F63] hover:text-[#3B2A24]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <a
          href={instagramUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#D8B6A7] bg-white px-4 py-2 text-xs font-semibold text-[#3B2A24]"
        >
          <Camera className="h-3.5 w-3.5 text-[#C8A77B]" />
          {instagramHandle}
        </a>
      </div>

      {/* Image Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightbox(item)}
            className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#E5D9CA] bg-[#EFE5D8] text-left cursor-pointer"
          >
            <Image
              src={item.imageUrl}
              alt={item.title}
              fill
              className="object-cover transition duration-500 group-hover:scale-105"
            />
            <span className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-[#3B2A24] opacity-0 transition group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" />
            </span>
            <div className="absolute inset-x-0 bottom-0 bg-[#3B2A24]/85 p-4 text-[#F7F1E8]">
              <p className="text-[10px] uppercase tracking-wider text-[#C8A77B]">
                {item.category}
              </p>
              <p className="font-display text-xl font-medium">{item.title}</p>
              <p className="mt-0.5 text-[11px] text-[#EFE5D8]/80 line-clamp-1">
                {item.caption}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-[#3B2A24] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="relative aspect-[4/3] w-full bg-[#EFE5D8]">
              <Image
                src={lightbox.imageUrl}
                alt={lightbox.title}
                fill
                className="object-cover"
              />
            </div>
            <div className="p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#C8A77B]">
                {lightbox.category}
              </p>
              <h3 className="mt-1 font-display text-2xl font-semibold">
                {lightbox.title}
              </h3>
              <p className="mt-1.5 text-xs text-[#806F63]">{lightbox.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
