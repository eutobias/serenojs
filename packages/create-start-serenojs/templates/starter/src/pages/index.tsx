"use client";

import { type ReactNode, useEffect, useState } from "react";

import { MarkdownPreview } from "@eutobias/serenojs/ui";

type MediaItem = {
  url: string;
  alt?: string;
  primary?: boolean;
};

type ObjectLink = {
  label: string;
  url?: string;
};

type ShowcaseItem = {
  id: number;
  title: string;
  contactEmail?: string;
  summary?: string;
  body?: string;
  rating?: number;
  published?: boolean;
  category?: string;
  releaseDate?: string;
  related?: number[];
  cover?: string;
  gallery?: MediaItem[];
  features?: string[];
  links?: ObjectLink[];
};

const categoryLabels: Record<string, string> = {
  design: "Design",
  engineering: "Engineering",
  marketing: "Marketing",
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatDate(value: string | undefined): string {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  const monthName = month ? MONTHS[Number(month) - 1] : undefined;
  if (!year || !monthName || !day) return value;
  return `${monthName} ${Number(day)}, ${year}`;
}

function isImage(url: string): boolean {
  return /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(url);
}

function safeLinkUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

async function readShowcase(): Promise<ShowcaseItem[]> {
  const response = await fetch("/api/showcase?limit=100");
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  const json = (await response.json()) as { items?: ShowcaseItem[] };
  return json.items ?? [];
}

function Field({
  label,
  type,
  children,
}: {
  label: string;
  type: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <dt>
        {label} <span className="field-type">{type}</span>
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function ShowcasePage() {
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await readShowcase());
    } catch {
      setError("Could not load the showcase records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const createSample = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/showcase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `SerenoJS field showcase #${items.length + 1}`,
          contactEmail: "hello@example.com",
          summary:
            "A single record that exercises every SerenoJS field type: text, e-mail, textarea, richtext, number, boolean, select, date, relation, media, media-list, list and object-list.",
          body: [
            "## Markdown richtext",
            "",
            "This body is **Markdown**, edited with the GitHub toolbar and",
            "rendered with a sanitized preview.",
            "",
            "> The stored value stays plain Markdown.",
            "",
            "- Bold, italic and headings",
            "- Lists and task lists",
            "- [Links](https://github.com/eutobias/serenojs)",
          ].join("\n"),
          rating: 5,
          published: true,
          category: "design",
          releaseDate: new Date().toISOString().slice(0, 10),
          related: items.slice(0, 2).map((item) => item.id),
          cover: "/images/showcase.svg",
          gallery: [
            { url: "/images/showcase.svg", alt: "Showcase cover", primary: true },
          ],
          features: ["Schema-driven", "REST API", "Cookie auth", "Object lists"],
          links: [
            { label: "SerenoJS", url: "https://github.com/eutobias/serenojs" },
            { label: "Waku", url: "https://waku.gg" },
          ],
        }),
      });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      await load();
    } catch {
      setError("Could not create the example record.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/showcase/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      await load();
    } catch {
      setError("Could not remove the record.");
    } finally {
      setBusy(false);
    }
  };

  const titles = new Map(items.map((item) => [item.id, item.title]));

  return (
    <main className="app">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            S
          </span>
          <span className="brand-name">SerenoJS</span>
          <span className="brand-tag">Starter</span>
        </a>
        <a className="admin-link" href="/admin">
          Open admin
        </a>
      </header>

      <section className="intro">
        <h1>Field showcase</h1>
        <p>
          One collection, every field type. Create a record here, then edit the
          same content in the admin panel.
        </p>
      </section>

      <section className="panel" aria-label="Showcase records">
        <div className="composer">
          <span className="composer-label">Schema demo</span>
          <div className="composer-row">
            <button
              className="btn btn-primary"
              type="button"
              disabled={busy}
              onClick={() => void createSample()}
            >
              {busy ? "Working…" : "Create example item"}
            </button>
            <a className="btn btn-ghost" href="/admin">
              Edit in admin
            </a>
          </div>
          <p className="hint">
            The record is created by the public API at{" "}
            <code>/api/showcase</code>.
          </p>
        </div>

        {error ? (
          <div className="state" role="alert">
            <strong>Something went wrong</strong>
            <p>{error}</p>
            <button
              className="btn btn-ghost btn-small"
              type="button"
              onClick={() => void load()}
            >
              Try again
            </button>
          </div>
        ) : null}

        <div className="list-head">
          <h2>Records</h2>
          <span className="count" aria-live="polite">
            {loading ? "Loading" : error ? "—" : `${items.length} item(s)`}
          </span>
        </div>

        {loading ? (
          <div className="skeleton" role="status" aria-label="Loading records">
            {[0, 1].map((index) => (
              <div className="skeleton-row" key={index} aria-hidden="true">
                <span className="skeleton-line" />
              </div>
            ))}
          </div>
        ) : error ? null : items.length === 0 ? (
          <div className="state">
            <strong>No records yet</strong>
            <p>Create the example item above to inspect every field type.</p>
          </div>
        ) : (
          <div className="showcase-list">
            {items.map((item) => (
              <article className="showcase-card" key={item.id}>
                <header className="showcase-head">
                  <div>
                    <h2>{item.title}</h2>
                    <p className="showcase-summary">{item.summary || "—"}</p>
                  </div>
                  <button
                    className="btn btn-danger btn-small"
                    type="button"
                    disabled={busy}
                    onClick={() => void remove(item.id)}
                  >
                    Remove
                  </button>
                </header>

                <dl className="field-grid">
                  <Field label="Title" type="text">
                    {item.title || "—"}
                  </Field>
                  <Field label="Contact email" type="email">
                    {item.contactEmail ? (
                      <a href={`mailto:${item.contactEmail}`}>
                        {item.contactEmail}
                      </a>
                    ) : (
                      "—"
                    )}
                  </Field>
                  <Field label="Summary" type="textarea">
                    {item.summary || "—"}
                  </Field>
                  <Field label="Body" type="richtext">
                    {item.body ? (
                      <MarkdownPreview value={item.body} />
                    ) : (
                      "—"
                    )}
                  </Field>
                  <Field label="Rating" type="number">
                    {item.rating ?? "—"}
                  </Field>
                  <Field label="Published" type="boolean">
                    <span className={item.published ? "chip chip-on" : "chip"}>
                      {item.published ? "Published" : "Draft"}
                    </span>
                  </Field>
                  <Field label="Category" type="select">
                    <span className="chip">
                      {categoryLabels[item.category ?? ""] ?? item.category ?? "—"}
                    </span>
                  </Field>
                  <Field label="Release date" type="date">
                    {formatDate(item.releaseDate)}
                  </Field>
                  <Field label="Related items" type="relation">
                    {(item.related ?? []).length === 0 ? (
                      "—"
                    ) : (
                      <span className="related-list">
                        {(item.related ?? []).map((id) => (
                          <span className="chip" key={id}>
                            {titles.get(id) ?? `#${id}`}
                          </span>
                        ))}
                      </span>
                    )}
                  </Field>
                  <Field label="Cover" type="media">
                    {item.cover && isImage(item.cover) ? (
                      <a href={item.cover} target="_blank" rel="noreferrer">
                        <img
                          className="media-thumb"
                          src={item.cover}
                          alt=""
                        />
                      </a>
                    ) : (
                      item.cover || "—"
                    )}
                  </Field>
                  <Field label="Gallery" type="media-list">
                    {(item.gallery ?? []).length === 0 ? (
                      "—"
                    ) : (
                      <span className="gallery">
                        {(item.gallery ?? []).map((media, index) =>
                          isImage(media.url) ? (
                            <img
                              className="media-thumb"
                              src={media.url}
                              alt={media.alt ?? ""}
                              key={`${media.url}-${index}`}
                            />
                          ) : (
                            <a
                              href={media.url}
                              target="_blank"
                              rel="noreferrer"
                              key={`${media.url}-${index}`}
                            >
                              {media.url.split("/").pop() ?? media.url}
                            </a>
                          ),
                        )}
                      </span>
                    )}
                  </Field>
                  <Field label="Features" type="list">
                    {(item.features ?? []).length === 0 ? (
                      "—"
                    ) : (
                      <span className="related-list">
                        {(item.features ?? []).map((feature, index) => (
                          <span className="chip" key={`${feature}-${index}`}>
                            {feature}
                          </span>
                        ))}
                      </span>
                    )}
                  </Field>
                  <Field label="Links" type="object-list">
                    {(item.links ?? []).length === 0 ? (
                      "—"
                    ) : (
                      <ul className="object-links">
                        {(item.links ?? []).map((link, index) => {
                          const href = safeLinkUrl(link.url);
                          return (
                            <li key={`${link.label}-${index}`}>
                              {href ? (
                                <a href={href} target="_blank" rel="noreferrer">
                                  {link.label}
                                </a>
                              ) : (
                                link.label
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </Field>
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="foot">
        Powered by{" "}
        <code>
          <a href="https://www.npmjs.com/package/@eutobias/serenojs">
            @eutobias/serenojs
          </a>
        </code>
      </footer>
    </main>
  );
}
