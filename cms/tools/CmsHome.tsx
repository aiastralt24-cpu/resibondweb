import type { AdminViewServerProps } from "payload";
import { redirect } from "next/navigation";
import { ArrowRight, Boxes, FileText, Image, Plus, SearchCheck, Layers3 } from "lucide-react";
import { cmsMfaAuthorized } from "@/lib/cms-mfa-access";
import styles from "./workspace.module.css";

export async function CmsHome({ initPageResult }: AdminViewServerProps) {
  const { req } = initPageResult;
  if (!await cmsMfaAuthorized(req)) redirect("/mfa?area=cms");
  const payload = req.payload;
  const [products, solutions, productDrafts, solutionDrafts, recentProducts, recentSolutions] = await Promise.all([
    payload.count({ collection: "products", where: { _status: { equals: "published" } }, overrideAccess: true }),
    payload.count({ collection: "solutions", where: { _status: { equals: "published" } }, overrideAccess: true }),
    payload.find({ collection: "products", draft: true, limit: 1, depth: 0, where: { _status: { equals: "draft" } }, overrideAccess: true }),
    payload.find({ collection: "solutions", draft: true, limit: 1, depth: 0, where: { _status: { equals: "draft" } }, overrideAccess: true }),
    payload.find({ collection: "products", draft: true, limit: 5, depth: 0, sort: "-updatedAt", overrideAccess: true }),
    payload.find({ collection: "solutions", draft: true, limit: 5, depth: 0, sort: "-updatedAt", overrideAccess: true }),
  ]);
  const recent = [
    ...recentProducts.docs.map(doc => ({ id: doc.id, name: doc.name, status: doc._status, updatedAt: doc.updatedAt, collection: "products", type: "Product" })),
    ...recentSolutions.docs.map(doc => ({ id: doc.id, name: doc.name, status: doc._status, updatedAt: doc.updatedAt, collection: "solutions", type: "Solution" })),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6);
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
  const stats = [
    { label: "Published products", value: products.totalDocs, href: "/cms/collections/products", icon: Boxes },
    { label: "Published solutions", value: solutions.totalDocs, href: "/cms/collections/solutions", icon: Layers3 },
    { label: "Current drafts", value: productDrafts.totalDocs + solutionDrafts.totalDocs, href: undefined, icon: FileText },
  ];
  const actions = [
    { title: "Products", description: "Manage the catalogue and technical details.", href: "/cms/collections/products", icon: Boxes },
    { title: "Solutions", description: "Edit application guides and FAQs.", href: "/cms/collections/solutions", icon: Layers3 },
    { title: "Media library", description: "Manage images and technical PDFs.", href: "/cms/collections/media", icon: Image },
    { title: "SEO Dashboard", description: "Review page metadata and run checks.", href: "/cms/seo-dashboard", icon: SearchCheck },
  ];
  return <main className={styles.workspace}>
    <header className={styles.hero}>
      <div><p className={styles.eyebrow}>Resibond CMS</p><h1>Content workspace</h1>
        <p>Manage your website content and keep it ready for publication.</p></div>
      <a className={styles.primary} href="/cms/collections/products/create"><Plus size={18} aria-hidden="true" /> New product</a>
    </header>
    <section aria-label="Content overview" className={styles.stats}>
      {stats.map(({ label, value, href, icon: Icon }) => {
        const content = <><span className={styles.statIcon}><Icon size={20} aria-hidden="true" /></span>
          <strong>{value}</strong><span>{label}</span></>;
        return href ? <a key={label} href={href} className={styles.stat}>{content}</a> :
          <div key={label} className={styles.stat}>{content}</div>;
      })}
    </section>
    <section><div className={styles.sectionHeading}><h2>Manage content</h2></div>
      <div className={styles.actions}>{actions.map(({ title, description, href, icon: Icon }) =>
        <a key={title} href={href} className={styles.action}>
          <Icon size={22} aria-hidden="true" /><div><strong>{title}</strong><p>{description}</p></div>
          <ArrowRight size={17} aria-hidden="true" />
        </a>)}</div>
    </section>
    <section className={styles.recent}><div className={styles.sectionHeading}><h2>Recently updated</h2></div>
      {recent.length ? <div className={styles.tableWrap}><table>
        <thead><tr><th>Content</th><th>Type</th><th>Status</th><th>Updated</th></tr></thead>
        <tbody>{recent.map(item => <tr key={item.collection + item.id}>
          <td><a href={"/cms/collections/" + item.collection + "/" + item.id}>{item.name}</a></td>
          <td>{item.type}</td><td><span className={styles.status} data-status={item.status}>{item.status === "published" ? "Published" : "Draft"}</span></td>
          <td>{date.format(new Date(item.updatedAt))}</td>
        </tr>)}</tbody>
      </table></div> : <p className={styles.empty}>No content yet. Create a product or solution to get started.</p>}
    </section>
  </main>;
}
