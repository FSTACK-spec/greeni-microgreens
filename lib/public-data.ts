import { unstable_cache } from "next/cache";
import { products } from "./catalog";
import { rows, one } from "./db";
import { demo, local } from "./env";
import { faq } from "@/components/common";
export async function allPacks() {
  const [ps, vs] = await Promise.all([
    products(),
    rows<{
      variant_id: string;
      product_id: string;
      pack: string;
      price: number;
      available: number;
    }>(
      "select v.id variant_id,v.product_id,v.pack,coalesce(v.sale_price,v.price) price,i.quantity-i.reserved available from product_variants v join inventory i on i.variant_id=v.id",
    ),
  ]);
  return ps.flatMap((p) =>
    vs.filter((v) => v.product_id === p.id).map((v) => ({ ...p, ...v })),
  );
}
async function readFaq() {
  const setting = await one<{ value: string[][] }>(
    "select value from site_settings where key='faq'",
  );
  return setting?.value || faq;
}
export const faqContent = local
  ? readFaq
  : unstable_cache(readFaq, ["faq"], { revalidate: 30, tags: ["catalog"] });

async function readTestimonials() {
  return rows<{ rating: number; body: string; name: string }>(
    "select r.rating,r.body,p.name from reviews r join products p on p.id=r.product_id where r.approved and p.active and ($1 or not p.demo) order by r.updated_at desc limit 3",
    [demo],
  );
}
export const approvedTestimonials = local
  ? readTestimonials
  : unstable_cache(readTestimonials, ["testimonials", demo ? "demo" : "live"], {
      revalidate: 30,
      tags: ["catalog"],
    });
