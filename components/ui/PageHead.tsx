import Link from "next/link";

export function PageHead({ crumb, title, lead, children }: { crumb: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="phead wrap">
      <nav className="crumbs mono" aria-label="Breadcrumb">
        <Link href="/">DVPL</Link>
        <span aria-hidden>/</span>
        <span>{crumb}</span>
      </nav>
      <h1 className="h1">{title}</h1>
      {lead && <p className="lead measure">{lead}</p>}
      {children}
    </header>
  );
}
