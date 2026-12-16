"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";

type SubstrateEntry = {
  name: string;
  slug: string;
  aliases: string[];
  products: Array<{ name: string; slug: string }>;
};

const families = [
  {
    index: "01",
    name: "Glass & glazing",
    substrates: ["Back-painted glass", "Glass", "Glass-to-metal interfaces", "Mirror", "Tinted panels"],
  },
  {
    index: "02",
    name: "Metals & panels",
    substrates: ["ACP", "Acrylic panels", "Aluminium", "Aluminium roofing", "Curtain-wall profiles", "Façade panels", "Metal", "Metal flanges", "Metal lap joints", "Steel"],
  },
  {
    index: "03",
    name: "Masonry & walls",
    substrates: ["Building joints", "Common building surfaces", "Concrete", "Construction materials", "Gypsum board", "Interior construction surfaces", "Masonry", "Plaster", "Plinths", "Porous masonry surfaces", "Wall tiles", "Walls"],
  },
  {
    index: "04",
    name: "Wood & finishes",
    substrates: ["Ceramic", "Granite", "Louvers", "Marble", "Non-porous surfaces", "Plywood", "Porcelain", "Porous surfaces", "Stone", "Wood"],
  },
  {
    index: "05",
    name: "Doors & windows",
    substrates: ["AC-to-window edge gaps", "Door frames", "Fire doors", "Fire windows", "Frame-to-wall joints", "Plastic", "PVC", "UPVC", "Window frames", "Window sills"],
  },
  {
    index: "06",
    name: "Bathrooms & sanitary",
    substrates: ["Commercial kitchens", "Kitchen sinks", "Sanitary fixtures", "Sanitaryware", "Shower units", "Toilets", "Washbasins"],
  },
  {
    index: "07",
    name: "Automotive & industrial",
    substrates: ["Automotive components", "Electrical assemblies", "Electrical boards", "Electronic components", "Engine components", "Industrial assemblies"],
  },
  {
    index: "08",
    name: "Specialist systems",
    substrates: ["Artificial grass", "Fire-rated assemblies", "HVAC ductwork"],
  },
];

function SearchIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m16 16 5 5" /></svg>;
}

function Arrow() {
  return <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h13M14 7l5 5-5 5" /></svg>;
}

export function SubstrateDirectory({ entries, heading, description }: { heading?: string; description?: string; entries: SubstrateEntry[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const entryByName = useMemo(() => new Map(entries.map((entry) => [entry.name, entry])), [entries]);

  const grouped = useMemo(() => families.map((family) => ({
    ...family,
    entries: family.substrates
      .map((name) => entryByName.get(name))
      .filter((entry): entry is SubstrateEntry => Boolean(entry))
      .filter((entry) => {
        if (!deferredQuery) return true;
        return `${entry.name} ${entry.aliases.join(" ")} ${entry.products.map((product) => product.name).join(" ")}`.toLowerCase().includes(deferredQuery);
      }),
  })).filter((family) => family.entries.length), [deferredQuery, entryByName]);

  const visibleCount = grouped.reduce((count, family) => count + family.entries.length, 0);

  return <div className="substrate-directory-page">
    <header className="internal-page-hero substrate-directory-hero" data-inner-page-hero>
      <div className="internal-page-hero__copy">
        <span className="section-index">Substrate directory · {entries.length} surfaces</span>
        <h1>{heading || "Start with the surface."}</h1>
        <p>{description || "Choose the material you need to seal or bond. We’ll show the products listed for it. Coatings and finishes can affect compatibility."}</p>
      </div>
    </header>
    <section className="directory-tools-band substrate-search-panel" aria-label="Search substrate directory">
        <label>
          <span className="sr-only">Search surfaces or materials</span>
          <SearchIcon />
          <input value={query} onInput={(event) => setQuery(event.currentTarget.value)} type="search" placeholder="Search surfaces or materials" />
          {query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear search">Clear</button> : null}
        </label>
        <p aria-live="polite"><strong>{visibleCount}</strong> {visibleCount === 1 ? "surface" : "surfaces"}{query ? " found" : ""}</p>
    </section>

    <section className="substrate-family-list" aria-label="Substrates grouped by material family">
      {grouped.map((family) => <section className="substrate-family" key={family.name}>
        <div className="substrate-family-heading">
          <span>{family.index}</span>
          <h2>{family.name}</h2>
        </div>
        <div className="substrate-rows">
          {family.entries.map((entry) => <Link href={`/substrates/${entry.slug}`} key={entry.slug}>
            <span className="substrate-name">{entry.name}</span>
            <span className="substrate-products">{entry.products.length} {entry.products.length === 1 ? "product" : "products"}</span>
            <Arrow />
          </Link>)}
        </div>
      </section>)}
      {!visibleCount ? <div className="substrate-empty">
        <h2>No matching surface.</h2>
        <p>Try a broader material name or search for a Resibond product.</p>
        <button type="button" onClick={() => setQuery("")}>View all surfaces</button>
      </div> : null}
    </section>

    <section className="substrate-help">
      <h2>Not sure how to classify the surface?</h2>
      <Link href="/contact?source=substrate-directory">Ask the Resibond team <Arrow /></Link>
    </section>
  </div>;
}
