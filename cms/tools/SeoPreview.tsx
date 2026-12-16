"use client";
import { useFormFields } from "@payloadcms/ui";
import styles from "./seo.module.css";

export function SeoPreview() {
  const values = useFormFields(([fields]) => ({
    title: String(fields.seoTitle?.value || ""),
    description: String(fields.seoDescription?.value || ""),
    path: String(fields.path?.value || "/"),
    socialTitle: String(fields.socialTitle?.value || ""),
    socialDescription: String(fields.socialDescription?.value || ""),
  }));
  return <section className={styles.preview}>
    <h3>Search and social preview</h3>
    <p className={styles.previewHint}>Updates as you edit the search and sharing fields.</p>
    <div className={styles.previewCard}>
      <small>Search result · Resibond · {values.path}</small>
      <strong>{values.title || "Search title"}</strong>
      <p>{values.description || "Search description"}</p>
    </div>
    <div className={styles.previewCard}>
      <small>Social sharing</small>
      <b>{values.socialTitle || values.title || "Social title"}</b>
      <p>{values.socialDescription || values.description || "Social description"}</p>
    </div>
    <small>Illustrative previews. Platforms may display different text.</small>
  </section>;
}
