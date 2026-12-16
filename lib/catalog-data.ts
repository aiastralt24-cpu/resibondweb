import type { Product } from "@/lib/catalog";
import { products as localProducts } from "@/lib/catalog";
import type { SolutionHub } from "@/lib/solutions";
import { solutions as localSolutions } from "@/lib/solutions";
import { cmsContentEnabled } from "./cms-runtime";
import { getSiteImageAlt } from "./site-image-alt";

type PayloadProduct = Partial<Product> & {
  id?: string | number;
  imageFile?: { url?: string | null } | number | null;
  tdsFile?: { url?: string | null } | number | null;
  imageURL?: string | null;
  tdsUrl?: string | null;
  environment?: Array<{ value: string }>;
  applications?: Array<{ value: string }>;
  substrates?: Array<{ value: string }>;
  benefits?: Array<{ value: string }>;
  packSizes?: Array<{ value: string }>;
  colours?: Array<{ value: string }>;
  preparation?: Array<{ value: string }>;
  applicationSteps?: Array<{ value: string }>;
  limitations?: Array<{ value: string }>;
  related?: Array<{ value: string }>;
};

const cmsConfigured = cmsContentEnabled();
const placeholderPackImage = "/assets/logos/RESIBOND NXT LOGO-02 1.jpg";

function strings(value: Array<{ value: string }> | string[] | undefined): string[] {
  if (!value) return [];
  return value.map((item) => typeof item === "string" ? item : item.value);
}

function mediaUrl(value: PayloadProduct["imageFile"] | PayloadProduct["tdsFile"]): string | undefined {
  return value && typeof value === "object" ? value.url || undefined : undefined;
}

async function fromPayload(record: PayloadProduct): Promise<Product> {
  const image = mediaUrl(record.imageFile) || record.imageURL || undefined;
  return {
    updatedAt: record.updatedAt || undefined,
    slug: record.slug || "",
    name: record.name || "",
    range: record.range || "Resibond",
    chemistry: record.chemistry || "Acrylic",
    image,
    imageAlt: await getSiteImageAlt(image || placeholderPackImage, image ? `${record.name || "Product"} product pack` : "Resibond NXT"),
    positioning: record.positioning || "",
    description: record.description || "",
    environment: strings(record.environment),
    applications: strings(record.applications),
    substrates: strings(record.substrates),
    benefits: strings(record.benefits),
    packSizes: strings(record.packSizes),
    colours: strings(record.colours),
    shelfLife: record.shelfLife || undefined,
    storage: record.storage || undefined,
    tdsUrl: mediaUrl(record.tdsFile) || record.tdsUrl || undefined,
    sourceUrl: record.sourceUrl || undefined,
    preparation: strings(record.preparation),
    applicationSteps: strings(record.applicationSteps),
    limitations: strings(record.limitations),
    related: strings(record.related),
  };
}

export async function getProducts(): Promise<Product[]> {
  if (!cmsConfigured) return localProducts;
  const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
  const payload = await getPayload({ config });
  const result = await payload.find({ collection: "products", where: { _status: { equals: "published" } }, limit: 1000, depth: 1, pagination: false, sort: "name" });
  return Promise.all(result.docs.map((doc) => fromPayload(doc as unknown as PayloadProduct)));
}

export async function getProductBySlug(slug: string): Promise<Product | undefined> {
  if (!cmsConfigured) return localProducts.find((product) => product.slug === slug);
  const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
  const payload = await getPayload({ config });
  const result = await payload.find({ collection: "products", where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] }, limit: 1, depth: 1 });
  return result.docs[0] ? await fromPayload(result.docs[0] as unknown as PayloadProduct) : undefined;
}

type PayloadSolution = Partial<SolutionHub> & {
  id?: string | number;
  productSlugs?: Array<{ value: string }>;
  applicationLabels?: Array<{ value: string }>;
  considerations?: Array<{ title: string; text: string }>;
  faqs?: Array<{ q: string; a: string }>;
};

function fromPayloadSolution(record: PayloadSolution): SolutionHub {
  return {
    updatedAt: record.updatedAt || undefined,
    slug: record.slug || "",
    name: record.name || "",
    shortName: record.shortName || "",
    title: record.title || "",
    description: record.description || "",
    intro: record.intro || "",
    body: record.body || "",
    productSlugs: strings(record.productSlugs),
    applicationLabels: strings(record.applicationLabels),
    considerations: record.considerations || [],
    faqs: record.faqs || [],
  };
}

export async function getSolutions(): Promise<SolutionHub[]> {
  if (!cmsConfigured) return localSolutions;
  const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
  const payload = await getPayload({ config });
  const result = await payload.find({ collection: "solutions", where: { _status: { equals: "published" } }, limit: 500, depth: 0, pagination: false, sort: "name" });
  return result.docs.map((doc) => fromPayloadSolution(doc as unknown as PayloadSolution));
}

export async function getSolutionBySlug(slug: string): Promise<SolutionHub | undefined> {
  if (!cmsConfigured) return localSolutions.find((solution) => solution.slug === slug);
  const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
  const payload = await getPayload({ config });
  const result = await payload.find({ collection: "solutions", where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] }, limit: 1 });
  return result.docs[0] ? fromPayloadSolution(result.docs[0] as unknown as PayloadSolution) : undefined;
}
