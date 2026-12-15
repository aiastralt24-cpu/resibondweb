import { getPayload } from "payload";
import config from "../payload.config";
import { products } from "../lib/catalog";
import { solutions } from "../lib/solutions";

if (process.env.NODE_ENV === "production" && (!process.env.DATABASE_URL || !process.env.PAYLOAD_SECRET)) {
  throw new Error("Set production DATABASE_URL and PAYLOAD_SECRET before importing content.");
}

async function main() {
  const payload = await getPayload({ config });
  let imported = 0;
  let skipped = 0;
  let solutionsImported = 0;
  let solutionsSkipped = 0;

  try {
    for (const product of products) {
      const existing = await payload.find({ collection: "products", where: { slug: { equals: product.slug } }, limit: 1, overrideAccess: true });
      if (existing.docs.length) {
        skipped += 1;
        continue;
      }

      const { image, tdsUrl, ...fields } = product;
      await payload.create({
        collection: "products",
        draft: false,
        overrideAccess: true,
        data: {
          ...fields,
          imageURL: image,
          tdsUrl,
          environment: product.environment.map((value) => ({ value })),
          applications: product.applications.map((value) => ({ value })),
          substrates: product.substrates.map((value) => ({ value })),
          benefits: product.benefits.map((value) => ({ value })),
          packSizes: product.packSizes.map((value) => ({ value })),
          colours: product.colours.map((value) => ({ value })),
          preparation: product.preparation.map((value) => ({ value })),
          applicationSteps: product.applicationSteps.map((value) => ({ value })),
          limitations: product.limitations.map((value) => ({ value })),
          related: product.related.map((value) => ({ value })),
          _status: "published",
        },
      });
      imported += 1;
      console.log(`Imported ${product.name}`);
    }

  for (const solution of solutions) {
    const existing = await payload.find({ collection: "solutions", where: { slug: { equals: solution.slug } }, limit: 1, overrideAccess: true });
    if (existing.docs.length) {
      solutionsSkipped += 1;
      continue;
    }
    await payload.create({
      collection: "solutions",
      draft: false,
      overrideAccess: true,
      data: {
        ...solution,
        productSlugs: solution.productSlugs.map((value) => ({ value })),
        applicationLabels: solution.applicationLabels.map((value) => ({ value })),
        _status: "published",
      },
    });
    solutionsImported += 1;
    console.log(`Imported solution ${solution.name}`);
  }
  console.log(`Content import finished. Products imported ${imported}; existing ${skipped}. Solutions imported ${solutionsImported}; existing ${solutionsSkipped}.`);
  } finally {
    await payload.destroy();
  }
}

void main();
