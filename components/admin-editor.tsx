"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { fieldLabel, type Spec } from "@/lib/admin-schema";
import { money } from "@/lib/types";
import { post } from "./store";
export type PickList = Record<string, { id: string; name: string }[]>;

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function initialText(v: unknown, type: string) {
  if (v === null || v === undefined) return "";
  if (type === "json") {
    try {
      const parsed = typeof v === "string" ? JSON.parse(v) : v;
      return JSON.stringify(parsed, null, 2);
    } catch {
      return typeof v === "string" ? v : JSON.stringify(v);
    }
  }
  return String(v);
}

const settingHints: Record<string, string> = {
  launch_approved: 'Set to true when policies, products, and PIN zones are ready for live checkout.',
  policy_content: 'JSON object with keys privacy-policy, terms-and-conditions, shipping-policy, refund-policy ({ "approved": true, "paragraphs": [...] }).',
  tax_bps: "Basis points (100 bps = 1%, 500 bps = 5% GST).",
  support_note: "Short quoted string shown alongside Hyderabad delivery & contact details.",
  faq: "Array of [question, answer] pairs shown on the homepage and FAQ page.",
};

export function Editor({
  module,
  spec,
  record = {},
  picks,
}: {
  module: string;
  spec: Spec;
  record?: Record<string, unknown>;
  picks: PickList;
}) {
  const router = useRouter(),
    [msg, feedback] = useState(""),
    [isError, setIsError] = useState(false),
    [busy, working] = useState(false),
    [slugLocked, setSlugLocked] = useState(Boolean(record.id)),
    [paiseValues, setPaiseValues] = useState<Record<string, string>>(() => {
      const init: Record<string, string> = {};
      for (const [k, type] of Object.entries(spec.fields)) {
        if (["money", "nullable-money"].includes(type) || k === "amount") {
          init[k] = initialText(record[k], type);
        }
      }
      return init;
    }),
    [kindValue, setKindValue] = useState(() => String(record.kind || "fixed")),
    formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      className="field-grid admin-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget,
          fd = new FormData(form);
        const values: Record<string, unknown> = {};
        for (const [k, type] of Object.entries(spec.fields)) {
          if (type === "json") {
            const raw = String(fd.get(k) ?? "").trim();
            try {
              JSON.parse(raw);
            } catch {
              setIsError(true);
              feedback(`Invalid JSON in "${fieldLabel(k)}".`);
              return;
            }
          }
          values[k] = type === "bool" ? fd.has(k) : fd.get(k);
        }
        working(true);
        setIsError(false);
        feedback("");
        try {
          await post("admin", { ...values, module, id: record.id });
          setIsError(false);
          feedback(record.id ? "Saved changes." : "Created record.");
          if (!record.id) {
            form.reset();
            setPaiseValues({});
            setSlugLocked(false);
          }
          router.refresh();
        } catch (err) {
          setIsError(true);
          feedback((err as Error).message);
        } finally {
          working(false);
        }
      }}
    >
      {Object.entries(spec.fields).map(([k, type]) => {
        const v = record[k],
          label = fieldLabel(k),
          list = picks[type.replace("optional-", "")],
          text = initialText(v, type);
        const required =
          !type.includes("optional") &&
          !["datetime", "nullable", "nullable-money"].includes(type);

        if (type === "bool")
          return (
            <label className="check" key={k}>
              <input
                name={k}
                type="checkbox"
                defaultChecked={
                  v === undefined ? ["active", "demo"].includes(k) : Boolean(v)
                }
              />
              {label}
            </label>
          );

        const isMoneyPreview =
          ["money", "nullable-money"].includes(type) ||
          (k === "amount" && kindValue === "fixed");
        const rawNum = Number(paiseValues[k] ?? text);
        const hasMoneyPreview =
          isMoneyPreview &&
          (paiseValues[k] ?? text) !== "" &&
          Number.isFinite(rawNum) &&
          rawNum >= 0;

        return (
          <label
            className={
              ["long", "optional-long", "json"].includes(type) ? "full" : ""
            }
            key={k}
          >
            <span className="admin-field-head">
              <span>{label}</span>
              {type === "json" && (
                <button
                  type="button"
                  className="admin-inline-btn"
                  onClick={() => {
                    const ta = formRef.current?.elements.namedItem(k) as
                      | HTMLTextAreaElement
                      | undefined;
                    if (!ta) return;
                    try {
                      ta.value = JSON.stringify(JSON.parse(ta.value), null, 2);
                      setIsError(false);
                      feedback("");
                    } catch {
                      setIsError(true);
                      feedback(`Fix JSON syntax before formatting.`);
                    }
                  }}
                >
                  Format JSON
                </button>
              )}
            </span>
            {list ? (
              <select name={k} defaultValue={text} required={required}>
                <option value="">Select…</option>
                {list.map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            ) : type.startsWith("enum:") ? (
              <select
                name={k}
                defaultValue={text || type.slice(5).split(",")[0]}
                onChange={(ev) => {
                  if (k === "kind") setKindValue(ev.target.value);
                }}
              >
                {type
                  .slice(5)
                  .split(",")
                  .map((o) => (
                    <option key={o}>{o}</option>
                  ))}
              </select>
            ) : type.endsWith("long") || type === "json" ? (
              <textarea
                name={k}
                className={type === "json" ? "admin-mono" : undefined}
                rows={type === "json" ? 6 : 3}
                defaultValue={text}
                required={required}
              />
            ) : (
              <input
                name={k}
                type={
                  [
                    "money",
                    "nullable-money",
                    "positive",
                    "optional-positive",
                  ].includes(type)
                    ? "number"
                    : "text"
                }
                defaultValue={text}
                required={required}
                placeholder={
                  type === "datetime" ? "YYYY-MM-DDTHH:mm:ss+05:30" : undefined
                }
                onChange={(ev) => {
                  const val = ev.target.value;
                  if (isMoneyPreview || k === "amount") {
                    setPaiseValues((prev) => ({ ...prev, [k]: val }));
                  }
                  if (k === "slug") {
                    setSlugLocked(Boolean(val.trim()));
                  }
                  if (
                    !record.id &&
                    !slugLocked &&
                    (k === "name" || k === "title") &&
                    "slug" in spec.fields
                  ) {
                    const slugInput = formRef.current?.elements.namedItem(
                      "slug",
                    ) as HTMLInputElement | undefined;
                    if (slugInput) slugInput.value = slugify(val);
                  }
                }}
              />
            )}
            {hasMoneyPreview && (
              <small className="field-hint">
                Displays as {money(Math.round(rawNum))} (100 paise = ₹1)
              </small>
            )}
            {type === "json" &&
              typeof record.key === "string" &&
              settingHints[record.key] && (
                <small className="field-hint">{settingHints[record.key]}</small>
              )}
          </label>
        );
      })}
      <div className="full admin-form-actions">
        <button className="button primary" disabled={busy}>
          {busy ? "Saving…" : record.id ? "Save changes" : "Create record"}
        </button>
      </div>
      {msg && (
        <p className={isError ? "feedback error full" : "feedback full"} role="status">
          {msg}
        </p>
      )}
    </form>
  );
}

export function Upload({
  id,
  currentUrl,
}: {
  id: string;
  currentUrl?: string;
}) {
  const router = useRouter(),
    [msg, set] = useState(""),
    [isError, setIsError] = useState(false),
    [busy, setBusy] = useState(false),
    [preview, setPreview] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const shown = preview || currentUrl;

  return (
    <form
      className="admin-upload"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setIsError(false);
        set("");
        try {
          const fd = new FormData(e.currentTarget);
          fd.set("id", id);
          const r = await fetch("/api/admin/upload", {
            method: "POST",
            body: fd,
          });
          const result = await r.json();
          if (!r.ok) throw Error(result.error);
          setIsError(false);
          set("Image uploaded and set as primary.");
          router.refresh();
        } catch (err) {
          setIsError(true);
          set((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="admin-upload-row">
        {shown && (
          <Image
            src={shown}
            alt="Product image preview"
            width={72}
            height={72}
            unoptimized
            className="admin-thumb"
          />
        )}
        <label>
          New primary product image (WebP/PNG/JPEG, up to 4 MB)
          <input
            type="file"
            name="image"
            required
            accept="image/jpeg,image/webp,image/png"
            onChange={(ev) => {
              const f = ev.target.files?.[0];
              if (preview) URL.revokeObjectURL(preview);
              setPreview(f ? URL.createObjectURL(f) : "");
            }}
          />
        </label>
        <button className="button outline" disabled={busy}>
          {busy ? "Uploading…" : "Upload image"}
        </button>
      </div>
      {msg && (
        <p className={isError ? "feedback error" : "feedback"} role="status">
          {msg}
        </p>
      )}
    </form>
  );
}
