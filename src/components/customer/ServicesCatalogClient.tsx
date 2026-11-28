"use client";

import Image from "next/image";
import Link from "next/link";
import { Clock, Search, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import type { Service, ServiceCategory } from "@/lib/types";
import { formatINR } from "@/lib/utils";

export function ServicesCatalogClient({
  categories,
  services,
}: {
  categories: ServiceCategory[];
  services: Service[];
}) {
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [packagesOnly, setPackagesOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (activeCategoryId !== "all" && s.categoryId !== activeCategoryId) {
        return false;
      }
      if (packagesOnly && !s.packageTag) return false;
      if (
        q &&
        !s.name.toLowerCase().includes(q) &&
        !s.description.toLowerCase().includes(q) &&
        !(s.categoryName || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [services, activeCategoryId, search, packagesOnly]);

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5D9CA] bg-white p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#806F63]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search haircuts, balayage, bridal, hydra facial..."
            className="w-full rounded-full border border-[#E5D9CA] bg-[#F7F1E8] py-2 pl-10 pr-4 text-xs text-[#3B2A24] outline-none focus:border-[#C8A77B]"
          />
        </div>
        <button
          type="button"
          onClick={() => setPackagesOnly((p) => !p)}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            packagesOnly
              ? "bg-[#3B2A24] text-[#F7F1E8]"
              : "border border-[#D8B6A7] bg-[#F7F1E8] text-[#3B2A24]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#C8A77B]" />
          Packages &amp; Bestsellers Only
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setActiveCategoryId("all")}
          className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            activeCategoryId === "all"
              ? "bg-[#3B2A24] text-[#F7F1E8]"
              : "border border-[#E5D9CA] bg-white text-[#806F63] hover:text-[#3B2A24]"
          }`}
        >
          All Categories ({services.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategoryId(cat.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              activeCategoryId === cat.id
                ? "bg-[#3B2A24] text-[#F7F1E8]"
                : "border border-[#E5D9CA] bg-white text-[#806F63] hover:text-[#3B2A24]"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D8B6A7] bg-white p-10 text-center text-sm text-[#806F63]">
          No services match your search criteria.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E5D9CA] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-48 w-full bg-[#EFE5D8]">
                <Image
                  src={srv.imageUrl}
                  alt={srv.name}
                  fill
                  className="object-cover"
                />
                {srv.packageTag && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#3B2A24]/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#C8A77B]">
                    {srv.packageTag}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#806F63]">
                    {srv.categoryName}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold">
                    {srv.name}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#806F63]">
                    {srv.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFE5D8] pt-4">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-bold text-[#3B2A24]">
                        {formatINR(srv.discountedPrice ?? srv.price)}
                      </span>
                      {srv.discountedPrice && (
                        <span className="text-xs text-[#806F63] line-through">
                          {formatINR(srv.price)}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#806F63]">
                      <Clock className="h-3 w-3" /> {srv.durationMins} mins
                    </span>
                  </div>

                  <Link
                    href={`/book?service=${srv.id}`}
                    className="rounded-full bg-[#3B2A24] px-4 py-2 text-xs font-semibold text-[#F7F1E8] transition hover:bg-[#523B33]"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
