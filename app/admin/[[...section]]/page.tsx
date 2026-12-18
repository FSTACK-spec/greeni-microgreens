import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { adminWorkspaceNav, findAdminGroup, modules } from "@/lib/admin-schema";
import { demo } from "@/lib/env";
import { Title } from "@/components/common";
import { Editor, Upload, type PickList } from "@/components/admin-editor";
import { ActionForm } from "@/components/forms";
import { money, lifecycle } from "@/lib/types";

export const metadata = {
  title: "Farm administration",
  robots: { index: false, follow: false },
};

function human(k: string) {
  return k.replaceAll("_", " ");
}

function readable(v: unknown) {
  if (v === null || v === undefined) return "—";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function shortDate(v: unknown) {
  if (!v) return "";
  const d = v instanceof Date ? v : new Date(String(v));
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

function badgeTone(status: string) {
  const s = status.toLowerCase();
  if (["delivered", "captured", "active", "approved", "closed", "processed"].includes(s))
    return "good";
  if (["pending payment", "new", "in progress", "paused", "held", "scheduled"].includes(s))
    return "warn";
  if (["cancelled", "failed", "refunded", "expired"].includes(s))
    return "bad";
  return "neutral";
}

type Props = {
  params: Promise<{ section?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
};

async function Overview({ days }: { days: number }) {
  const [m, chart, txn, enquiries, readiness, settings] = await Promise.all([
    one<{
      revenue: number;
      orders: number;
      subs: number;
      customers: number;
      pending: number;
      stock: number;
    }>(
      `select (select coalesce(sum(amount),0) from payments where status='captured')-(select coalesce(sum(amount),0) from refunds where status='processed') revenue,(select count(*) from orders) orders,(select count(*) from subscriptions where status='active') subs,(select count(*) from profiles) customers,(select count(*) from orders where status='Pending Payment') pending,(select count(*) from inventory where quantity-reserved<5) stock`,
    ),
    rows<{ day: string; orders: number; revenue: number }>(
      `select g::date::text as "day",(select count(*)::int from orders o where (o.created_at at time zone 'Asia/Kolkata')::date=g::date) orders,(select coalesce(sum(amount),0)::bigint from payments p where status='captured' and (p.created_at at time zone 'Asia/Kolkata')::date=g::date) revenue from generate_series((now() at time zone 'Asia/Kolkata')::date-$1::int+1,(now() at time zone 'Asia/Kolkata')::date,interval '1 day') g order by g`,
      [days],
    ),
    rows<{ status: string; amount: number; created_at: unknown }>(
      "select status,amount,created_at from payments order by created_at desc limit 5",
    ),
    rows<{ name: string; status: string; created_at: unknown }>(
      "select name,status,created_at from (select name,status,created_at from bulk_enquiries union all select name,status,created_at from contact_enquiries union all select name,status,created_at from workshop_enquiries) e order by created_at desc limit 5",
    ),
    one<{
      categories: number;
      live_products: number;
      all_products: number;
      variants: number;
      live_zones: number;
      all_zones: number;
    }>(
      `select (select count(*)::int from categories) categories,(select count(*)::int from products where active and not demo) live_products,(select count(*)::int from products where active) all_products,(select count(*)::int from product_variants) variants,(select count(*)::int from delivery_zones where active and not demo) live_zones,(select count(*)::int from delivery_zones where active) all_zones`,
    ),
    rows<{ key: string; value: unknown }>(
      "select key, value from site_settings where key in ('launch_approved','policy_content')",
    ),
  ]);

  const settingMap = new Map(settings.map((s) => [s.key, s.value]));
  const launchApproved =
    settingMap.get("launch_approved") === true ||
    settingMap.get("launch_approved") === "true";
  const policies = (settingMap.get("policy_content") || {}) as Record<
    string,
    { approved?: boolean }
  >;
  const policyKeys = [
    "privacy-policy",
    "terms-and-conditions",
    "shipping-policy",
    "refund-policy",
  ];
  const approvedPolicies = policyKeys.filter((k) => Boolean(policies[k]?.approved)).length;

  const totalChartOrders = chart.reduce((sum, c) => sum + Number(c.orders), 0);
  const totalChartRevenue = chart.reduce((sum, c) => sum + Number(c.revenue), 0);

  const checklist = [
    {
      label: "Categories",
      ready: Number(readiness.categories) > 0,
      note: `${readiness.categories} created`,
      href: "/admin/categories",
    },
    {
      label: "Products & packs",
      ready: Number(demo ? readiness.all_products : readiness.live_products) > 0 && Number(readiness.variants) > 0,
      note: `${demo ? readiness.all_products : readiness.live_products} products · ${readiness.variants} packs`,
      href: "/admin/products",
    },
    {
      label: "Delivery PIN zones",
      ready: Number(demo ? readiness.all_zones : readiness.live_zones) > 0,
      note: `${demo ? readiness.all_zones : readiness.live_zones} active zones`,
      href: "/admin/delivery-zones",
    },
    {
      label: "Legal policies & launch flag",
      ready: launchApproved && approvedPolicies === 4,
      note: `${approvedPolicies}/4 policies · launch ${launchApproved ? "on" : "off"}`,
      href: "/admin/settings",
    },
  ];

  const kpis = [
    {
      label: "Net revenue",
      value: money(Number(m.revenue)),
      href: "/admin/transactions",
    },
    {
      label: "Orders",
      value: String(m.orders),
      href: "/admin/orders",
      warn: Number(m.pending) > 0,
    },
    {
      label: "Active subscriptions",
      value: String(m.subs),
      href: "/admin/subscriptions",
    },
    {
      label: "Low-stock packs",
      value: String(m.stock),
      href: "/admin/inventory",
      warn: Number(m.stock) > 0,
    },
  ];

  const allReady = checklist.every((c) => c.ready);

  return (
    <>
      <div className="dashboard-grid admin-kpis admin-kpis-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className={"panel metric admin-kpi" + (k.warn ? " is-warn" : "")}
          >
            <small>{k.label}</small>
            <b>{k.value}</b>
          </Link>
        ))}
      </div>

      <div className="panel admin-readiness">
        <div className="admin-panel-head">
          <div>
            <h3>Store readiness</h3>
            <p className="admin-sub">
              {allReady
                ? demo
                  ? "All 4 launch checks are complete. Turn off demo mode when switching to live checkout."
                  : "All 4 launch checks are complete and active on the live store."
                : demo
                  ? "Staging mode — demo items stay visible until live launch."
                  : "Production mode — complete every item below before accepting live orders."}
            </p>
          </div>
          <Link href="/admin/settings" className="text-link">
            Store settings →
          </Link>
        </div>
        <div className="admin-check-grid">
          {checklist.map((item) => (
            <Link key={item.label} href={item.href} className="admin-check-item">
              <span
                className={
                  "admin-badge " + (item.ready ? "good" : "warn")
                }
              >
                {item.ready ? "Ready" : "Needs setup"}
              </span>
              <strong>{item.label}</strong>
              <small>{item.note}</small>
            </Link>
          ))}
        </div>
      </div>

      <div className="panel subsection">
        <div className="admin-panel-head">
          <div>
            <h3>Sales activity</h3>
            <p className="admin-sub">
              {totalChartOrders} orders · {money(totalChartRevenue)} over the last {days} days (IST)
            </p>
          </div>
          <nav className="chips" aria-label="Sales activity range">
            {[7, 30, 90].map((d) => (
              <Link
                key={d}
                href={"/admin?days=" + d}
                className={"chip " + (d === days ? "active" : "")}
              >
                {d} days
              </Link>
            ))}
          </nav>
        </div>
        {totalChartOrders === 0 && totalChartRevenue === 0 ? (
          <p className="admin-empty-chart">
            No orders or captured payments in this {days}-day window yet. Daily bars populate automatically once orders arrive.
          </p>
        ) : (
          (["orders", "revenue"] as const).map((k) => {
            const max = Math.max(1, ...chart.map((c) => Number(c[k])));
            return (
              <div key={k} className="admin-chart-block">
                <div className="admin-chart-label">
                  <b>{k === "orders" ? "Orders" : "Captured revenue"}</b>
                  <small>
                    {k === "orders"
                      ? `${totalChartOrders} total`
                      : money(totalChartRevenue)}
                  </small>
                </div>
                <div className="bars" aria-label={k + " over " + days + " days"}>
                  {chart.map((c) => (
                    <div
                      key={c.day}
                      style={{
                        height: Math.max(4, (100 * Number(c[k])) / max) + "px",
                      }}
                      title={
                        c.day +
                        " · " +
                        (k === "orders" ? c.orders : money(Number(c.revenue)))
                      }
                    />
                  ))}
                </div>
                {chart.length > 1 && (
                  <div className="admin-chart-axis">
                    <span>{chart[0].day}</span>
                    <span>{chart[chart.length - 1].day}</span>
                  </div>
                )}
              </div>
            );
          })
        )}
        <details className="record">
          <summary>View chart data</summary>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Date (IST)</th>
                  <th>Orders</th>
                  <th>Captured revenue</th>
                </tr>
              </thead>
              <tbody>
                {chart.map((c) => (
                  <tr key={c.day}>
                    <td>{c.day}</td>
                    <td>{c.orders}</td>
                    <td>{money(Number(c.revenue))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>

      <div className="two subsection">
        <div className="panel">
          <div className="admin-panel-head">
            <h3>Recent transactions</h3>
            <Link href="/admin/transactions" className="text-link">
              View all →
            </Link>
          </div>
          {txn.length ? (
            <ul className="admin-mini-list">
              {txn.map((r, i) => (
                <li key={i}>
                  <span>
                    <strong>{money(Number(r.amount))}</strong> ·{" "}
                    <small>{shortDate(r.created_at)}</small>
                  </span>
                  <span className={"admin-badge " + badgeTone(String(r.status))}>
                    {String(r.status)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-sub">No transactions recorded yet.</p>
          )}
        </div>
        <div className="panel">
          <div className="admin-panel-head">
            <h3>Recent enquiries</h3>
            <Link href="/admin/enquiries" className="text-link">
              View all →
            </Link>
          </div>
          {enquiries.length ? (
            <ul className="admin-mini-list">
              {enquiries.map((r, i) => (
                <li key={i}>
                  <span>
                    <strong>{String(r.name)}</strong> ·{" "}
                    <small>{shortDate(r.created_at)}</small>
                  </span>
                  <span className={"admin-badge " + badgeTone(String(r.status))}>
                    {String(r.status)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-sub">No customer enquiries yet.</p>
          )}
        </div>
      </div>
    </>
  );
}

export default async function Admin({ params, searchParams }: Props) {
  const parts = (await params).section || [],
    tab = parts[0] || "",
    q = await searchParams,
    u = await currentUser();
  if (!u) redirect("/login?next=/admin");
  if (!u.admin)
    return (
      <div className="wrap section">
        <Title title="Administrator access required" />
        <Link href="/account" className="button outline">
          Back to my account
        </Link>
      </div>
    );
  if (parts.length > 1 || (tab && !Object.hasOwn(modules, tab))) notFound();
  const spec = modules[tab],
    page = Math.max(1, Number.parseInt(q.page || "1") || 1),
    term = (q.q || "").slice(0, 100);

  const pickTables = spec
    ? ["categories", "products", "blog_categories"].filter((table) =>
        Object.values(spec.fields).some(
          (v) => v.replace("optional-", "") === table,
        ),
      )
    : [];

  const [badges, list, thumbRows, ...pickResults] = await Promise.all([
    one<{
      orders: number;
      inventory: number;
      enquiries: number;
      workshop_enquiries: number;
      contact_enquiries: number;
      reviews: number;
    }>(
      `select
        (select count(*)::int from orders where status in ('Pending Payment','Paid','Preparing')) orders,
        (select count(*)::int from inventory where quantity-reserved<5) inventory,
        (select count(*)::int from bulk_enquiries where status='New') enquiries,
        (select count(*)::int from workshop_enquiries where status='New') workshop_enquiries,
        (select count(*)::int from contact_enquiries where status='New') contact_enquiries,
        (select count(*)::int from reviews where not approved) reviews`,
    ),
    spec
      ? term
        ? rows(
            `select d.*${tab === "inventory" ? ",v.sku,v.pack,d.quantity-d.reserved available" : ""} from ${spec.table} d ${tab === "inventory" ? "join product_variants v on v.id=d.variant_id" : ""} where (to_jsonb(d)::text ilike $1 ${tab === "inventory" ? "or v.sku ilike $1" : ""}) order by d.created_at desc,d.id limit 31 offset $2`,
            ["%" + term + "%", (page - 1) * 30],
          )
        : rows(
            `select d.*${tab === "inventory" ? ",v.sku,v.pack,d.quantity-d.reserved available" : ""} from ${spec.table} d ${tab === "inventory" ? "join product_variants v on v.id=d.variant_id" : ""} order by d.created_at desc,d.id limit 31 offset $1`,
            [(page - 1) * 30],
          )
      : Promise.resolve([]),
    tab === "products"
      ? rows<{ product_id: string; url: string }>(
          "select distinct on (product_id) product_id, url from product_images order by product_id, position, id",
        )
      : Promise.resolve([] as { product_id: string; url: string }[]),
    ...pickTables.map((table) =>
      rows<{ id: string; name: string }>(
        `select id,name from ${table} order by name`,
      ),
    ),
  ]);

  const badgeCounts: Record<string, number> = {
    orders: Number(badges.orders),
    inventory: Number(badges.inventory),
    enquiries: Number(badges.enquiries),
    "workshop-enquiries": Number(badges.workshop_enquiries),
    "contact-enquiries": Number(badges.contact_enquiries),
    reviews: Number(badges.reviews),
  };

  const thumbMap = new Map(thumbRows.map((t) => [t.product_id, t.url]));

  const picks: PickList = {};
  pickTables.forEach((table, idx) => {
    picks[table] = pickResults[idx] || [];
  });

  const activeGroup = findAdminGroup(tab);
  const groupBadge = (g: (typeof adminWorkspaceNav)[number]) =>
    (g.badgeKeys || []).reduce((sum, k) => sum + (badgeCounts[k] || 0), 0);

  const visible = list.slice(0, 30);

  return (
    <div className="admin-frame">
      <header className="admin-brandbar">
        <div className="wrap admin-brandbar-in">
          <Link href="/admin" className="admin-brand">
            <Image
              src="/logos/horizontal.svg"
              alt="Greeni Microgreens"
              width={132}
              height={40}
              loading="eager"
            />
            <span className="admin-role-tag">Admin</span>
          </Link>
          <div className="admin-topbar-actions">
            <span className="admin-identity">
              <ShieldCheck size={15} />
              <span>{u.email}</span>
              <span className={"admin-badge " + (demo ? "warn" : "good")}>
                {demo ? "Staging" : "Live"}
              </span>
            </span>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="button outline admin-sm-btn"
            >
              View store <ExternalLink size={14} />
            </Link>
            <ActionForm op="logout" button="Sign out" to="/login" />
          </div>
        </div>
      </header>

      <div className="wrap page admin-shell">
        <div className="admin-page-head">
          <h1>{spec?.title || "Farm overview"}</h1>
          {activeGroup.tabs && activeGroup.tabs.length > 1 && (
            <nav
              className="chips admin-subtabs"
              aria-label={activeGroup.label + " sections"}
            >
              {activeGroup.tabs.map((sub) => {
                const subCount = badgeCounts[sub.key] || 0;
                return (
                  <Link
                    key={sub.key}
                    href={"/admin/" + sub.key}
                    className={"chip " + (sub.key === tab ? "active" : "")}
                  >
                    <span>{sub.label}</span>
                    {subCount > 0 && (
                      <span className="admin-subtab-count">{subCount}</span>
                    )}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <details className="admin-mobile-drawer">
          <summary>
            <span>{activeGroup.label}</span>
            <small>Switch section</small>
          </summary>
          <div className="admin-mobile-chips">
            {adminWorkspaceNav.map((g) => {
              const count = groupBadge(g);
              return (
                <Link
                  key={g.key || "overview"}
                  href={g.key ? "/admin/" + g.key : "/admin"}
                  className={g.key === activeGroup.key ? "active" : ""}
                >
                  <span>{g.label}</span>
                  {count > 0 && (
                    <span className="admin-nav-badge">{count}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </details>

        <div className="account-layout admin-layout">
          <nav className="sidenav admin-nav" aria-label="Admin modules">
            {adminWorkspaceNav.map((g) => {
              const count = groupBadge(g);
              return (
                <Link
                  key={g.key || "overview"}
                  href={g.key ? "/admin/" + g.key : "/admin"}
                  className={g.key === activeGroup.key ? "active" : ""}
                >
                  <span>{g.label}</span>
                  {count > 0 && (
                    <span className="admin-nav-badge">{count}</span>
                  )}
                </Link>
              );
            })}
          </nav>

        <div className="admin-main">
          {!spec ? (
            <Overview
              days={[7, 30, 90].includes(Number(q.days)) ? Number(q.days) : 7}
            />
          ) : (
            <>
              <form className="filters admin-toolbar">
                <label>
                  Search {spec.title.toLowerCase()}
                  <input
                    name="q"
                    defaultValue={term}
                    placeholder="Name, reference or status"
                  />
                </label>
                <button className="button outline">Search</button>
                {term && (
                  <Link href={"/admin/" + tab} className="button quiet">
                    Reset
                  </Link>
                )}
                {tab === "orders" && (
                  <a
                    className="button outline"
                    href={"/api/admin/export?q=" + encodeURIComponent(term)}
                  >
                    Export matching orders
                  </a>
                )}
              </form>

              <div className="admin-list-bar">
                <span>
                  Showing <strong>{visible.length}</strong>{" "}
                  {visible.length === 1 ? "record" : "records"}
                  {page > 1 ? ` · Page ${page}` : ""}
                  {term ? ` matching "${term}"` : ""}
                </span>
              </div>

              {spec.create && (
                <details className="record admin-create">
                  <summary>Create new record</summary>
                  <Editor module={tab} spec={spec} picks={picks} />
                </details>
              )}

              {!visible.length && (
                <div className="empty">
                  <p>No matching records.</p>
                  {term && (
                    <Link href={"/admin/" + tab} className="button outline">
                      Clear search
                    </Link>
                  )}
                </div>
              )}

              {visible.map((r) => {
                const isEnquiry = [
                  "enquiries",
                  "workshop-enquiries",
                  "contact-enquiries",
                ].includes(tab);
                const statusStr = r.status ? String(r.status) : "";
                return (
                  <details className="record" key={String(r.id)}>
                    <summary className="admin-record-summary">
                      <span className="admin-record-title">
                        <span>{readable(r[spec.label])}</span>
                        {tab === "products" && r.sku ? (
                          <small className="admin-sku">{String(r.sku)}</small>
                        ) : tab === "variants" && r.pack ? (
                          <small className="admin-sku">{String(r.pack)}</small>
                        ) : tab === "inventory" && r.pack ? (
                          <small className="admin-sku">{String(r.pack)}</small>
                        ) : tab === "delivery-zones" && r.pin ? (
                          <small className="admin-sku">{String(r.pin)}</small>
                        ) : tab === "subscriptions" && r.request ? (
                          <small className="admin-sku">
                            {String(r.request)}
                          </small>
                        ) : isEnquiry && r.email ? (
                          <small className="admin-sku">{String(r.email)}</small>
                        ) : null}
                      </span>
                      <span className="admin-record-meta">
                        {statusStr && (
                          <span className={"admin-badge " + badgeTone(statusStr)}>
                            {statusStr}
                          </span>
                        )}
                        {tab === "inventory" && r.available !== undefined && (
                          <span
                            className={
                              "admin-badge " +
                              (Number(r.available) < 5 ? "warn" : "good")
                            }
                          >
                            {Number(r.available)} available
                          </span>
                        )}
                        {tab === "orders" && r.total !== undefined && (
                          <span className="admin-badge neutral">
                            {money(Number(r.total))}
                          </span>
                        )}
                        {(tab === "variants" || tab === "plans") &&
                          r.price !== undefined && (
                            <span className="admin-badge neutral">
                              {money(Number(r.price))}
                            </span>
                          )}
                        {r.featured === true && (
                          <span className="admin-badge good">Featured</span>
                        )}
                        {r.active === false && (
                          <span className="admin-badge bad">Hidden</span>
                        )}
                        {r.demo === true && (
                          <span className="admin-badge warn">Sample</span>
                        )}
                        {tab === "reviews" && (
                          <span
                            className={
                              "admin-badge " + (r.approved ? "good" : "warn")
                            }
                          >
                            {r.approved ? "Approved" : "Pending review"}
                          </span>
                        )}
                      </span>
                    </summary>

                    <div className="admin-record-body">
                      {isEnquiry && (
                        <div className="admin-enquiry-box">
                          <div>
                            <strong>Email:</strong> {readable(r.email)}{" "}
                            {r.phone ? `· Phone: ${readable(r.phone)}` : ""} ·{" "}
                            <small>{shortDate(r.created_at)}</small>
                          </div>
                          {Boolean(r.details) && (
                            <pre className="admin-json-preview">
                              {JSON.stringify(r.details, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}

                      {tab === "inventory" && (
                        <ActionForm
                          op="admin"
                          extra={{ module: tab, id: r.id }}
                          fields={[
                            {
                              name: "delta",
                              label: "Stock adjustment (+/−)",
                              type: "number",
                            },
                            { name: "reason", label: "Reason" },
                          ]}
                          button="Adjust stock"
                          refresh
                        />
                      )}

                      {tab === "orders" && (
                        <OrderAdmin
                          id={String(r.id)}
                          status={String(r.status)}
                        />
                      )}

                      {tab === "subscriptions" &&
                        ["active", "paused"].includes(String(r.status)) && (
                          <ActionForm
                            op="admin"
                            extra={{ module: tab, id: r.id }}
                            fields={[
                              {
                                name: "action",
                                label: "Subscription action",
                                options: [
                                  "pause deliveries",
                                  "resume deliveries",
                                  "cancel",
                                  "decline request",
                                ],
                              },
                            ]}
                            button="Apply action"
                            refresh
                          />
                        )}

                      {!!Object.keys(spec.fields).length && (
                        <Editor
                          module={tab}
                          spec={spec}
                          record={JSON.parse(JSON.stringify(r))}
                          picks={picks}
                        />
                      )}

                      {tab === "products" && (
                        <div className="admin-product-extras">
                          <Upload
                            id={String(r.id)}
                            currentUrl={thumbMap.get(String(r.id))}
                          />
                          <Link
                            href={"/admin/variants"}
                            className="text-link"
                          >
                            Manage packs and prices →
                          </Link>
                        </div>
                      )}

                      <details className="admin-raw-wrap">
                        <summary className="admin-raw-summary">
                          Technical details · ID {String(r.id).slice(0, 8)}
                        </summary>
                        <div className="scroll">
                          <table>
                            <tbody>
                              {Object.entries(r)
                                .filter(
                                  ([k]) =>
                                    !["tracking_hash", "request_id"].includes(
                                      k,
                                    ),
                                )
                                .map(([k, v]) => (
                                  <tr key={k}>
                                    <th>{human(k)}</th>
                                    <td>{readable(v)}</td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    </div>
                  </details>
                );
              })}

              {(page > 1 || list.length > 30) && (
                <nav className="pager" aria-label="Records pagination">
                  {page > 1 && (
                    <Link
                      href={
                        "?q=" + encodeURIComponent(term) + "&page=" + (page - 1)
                      }
                    >
                      Previous
                    </Link>
                  )}
                  {list.length > 30 && (
                    <Link
                      href={
                        "?q=" + encodeURIComponent(term) + "&page=" + (page + 1)
                      }
                    >
                      Next
                    </Link>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

async function OrderAdmin({ id, status }: { id: string; status: string }) {
  const lines = await rows(
    "select name,pack,quantity,price from order_items where order_id=$1",
    [id],
  );
  const idx = lifecycle.indexOf(status as (typeof lifecycle)[number]);
  const options = [
    ...(idx >= 1 && idx <= 5 ? [lifecycle[idx + 1]] : []),
    ...(idx >= 0 && idx < 6 ? ["Cancelled"] : []),
  ];
  return (
    <div className="admin-order-box">
      <h4>Order items</h4>
      {lines.map((l, i) => (
        <p key={i}>
          {String(l.name)} · {String(l.pack)} × {Number(l.quantity)} ·{" "}
          {money(Number(l.price))}
        </p>
      ))}
      {options.length > 0 && (
        <ActionForm
          op="admin"
          extra={{ module: "orders", id }}
          fields={[{ name: "status", label: "Next status", options }]}
          button="Update order"
          refresh
        />
      )}
    </div>
  );
}
