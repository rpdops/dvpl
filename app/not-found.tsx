import Link from "next/link";

export default function NotFound() {
  return (
    <section className="phead wrap" style={{ minHeight: "70vh" }}>
      <p className="mono muted">404</p>
      <h1 className="h1" style={{ marginTop: 24 }}>
        No drawing at this address.
      </h1>
      <p className="mt-7">
        <Link className="btn" href="/projects/">
          Project directory
        </Link>
      </p>
    </section>
  );
}
