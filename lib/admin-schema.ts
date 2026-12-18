export type Spec = {
  table: string;
  title: string;
  fields: Record<string, string>;
  label: string;
  create?: boolean;
};
export const modules: Record<string, Spec> = {
  products: {
    table: "products",
    title: "Products",
    label: "name",
    create: true,
    fields: {
      name: "text",
      slug: "slug",
      sku: "text",
      category_id: "categories",
      summary: "text",
      description: "long",
      storage: "optional-long",
      usage: "optional-long",
      nutrition: "optional-long",
      featured: "bool",
      active: "bool",
      demo: "bool",
      seo_title: "optional",
      seo_description: "optional",
    },
  },
  categories: {
    table: "categories",
    title: "Categories",
    label: "name",
    create: true,
    fields: {
      name: "text",
      slug: "slug",
      description: "optional",
      image: "image",
    },
  },
  variants: {
    table: "product_variants",
    title: "Product packs",
    label: "sku",
    create: true,
    fields: {
      product_id: "products",
      sku: "text",
      pack: "text",
      price: "money",
      sale_price: "nullable-money",
    },
  },
  orders: { table: "orders", title: "Orders", label: "email", fields: {} },
  customers: {
    table: "profiles",
    title: "Customers",
    label: "email",
    fields: {},
  },
  subscriptions: {
    table: "subscriptions",
    title: "Subscribers",
    label: "status",
    fields: {},
  },
  plans: {
    table: "subscription_plans",
    title: "Subscription plans",
    label: "name",
    create: true,
    fields: {
      name: "text",
      slug: "slug",
      description: "text",
      price: "money",
      frequency_days: "days",
      packs: "positive",
      days: "positive",
      benefits: "text",
      provider_plan: "nullable",
      active: "bool",
      demo: "bool",
    },
  },
  deliveries: {
    table: "subscription_deliveries",
    title: "Subscription deliveries",
    label: "scheduled",
    fields: { status: "enum:Scheduled,Paused,Delivered,Cancelled" },
  },
  inventory: {
    table: "inventory",
    title: "Inventory",
    label: "sku",
    fields: {},
  },
  movements: {
    table: "inventory_movements",
    title: "Inventory history",
    label: "reason",
    fields: {},
  },
  coupons: {
    table: "coupons",
    title: "Coupons",
    label: "code",
    create: true,
    fields: {
      code: "code",
      kind: "enum:fixed,percent",
      amount: "positive",
      minimum: "money",
      cap: "nullable-money",
      expires_at: "datetime",
      usage_limit: "optional-positive",
      per_customer: "optional-positive",
      product_id: "optional-products",
      category_id: "optional-categories",
      active: "bool",
    },
  },
  reviews: {
    table: "reviews",
    title: "Reviews",
    label: "body",
    fields: { approved: "bool" },
  },
  "delivery-zones": {
    table: "delivery_zones",
    title: "Delivery zones",
    label: "area",
    create: true,
    fields: {
      pin: "pin",
      area: "text",
      city: "text",
      charge: "money",
      minimum: "money",
      window: "text",
      active: "bool",
      demo: "bool",
    },
  },
  blog: {
    table: "blog_posts",
    title: "Blog articles",
    label: "title",
    create: true,
    fields: {
      title: "text",
      slug: "slug",
      category_id: "blog_categories",
      summary: "text",
      body: "long",
      image: "image",
      author: "text",
      published: "bool",
      published_at: "datetime",
      seo_title: "optional",
      seo_description: "optional",
    },
  },
  "blog-categories": {
    table: "blog_categories",
    title: "Journal categories",
    label: "name",
    create: true,
    fields: { name: "text" },
  },
  workshops: {
    table: "workshops",
    title: "Workshops",
    label: "title",
    create: true,
    fields: {
      title: "text",
      description: "long",
      starts_at: "datetime",
      price: "nullable-money",
      capacity: "optional-positive",
      active: "bool",
    },
  },
  enquiries: {
    table: "bulk_enquiries",
    title: "Bulk enquiries",
    label: "name",
    fields: { status: "enum:New,In progress,Closed" },
  },
  "workshop-enquiries": {
    table: "workshop_enquiries",
    title: "Workshop enquiries",
    label: "name",
    fields: { status: "enum:New,In progress,Closed" },
  },
  "contact-enquiries": {
    table: "contact_enquiries",
    title: "Contact enquiries",
    label: "name",
    fields: { status: "enum:New,In progress,Closed" },
  },
  settings: {
    table: "site_settings",
    title: "Website settings",
    label: "key",
    fields: { value: "json" },
  },
  transactions: {
    table: "payments",
    title: "Transactions",
    label: "provider_payment",
    fields: {},
  },
  refunds: {
    table: "refunds",
    title: "Refund records",
    label: "provider_refund",
    fields: {},
  },
  audit: {
    table: "admin_audit_logs",
    title: "Audit log",
    label: "action",
    fields: {},
  },
  newsletter: {
    table: "newsletter_subscribers",
    title: "Newsletter subscribers",
    label: "email",
    fields: {},
  },
};
export const labels: Record<string, string> = {
  name: "Name",
  slug: "URL slug",
  category_id: "Category",
  product_id: "Product",
  summary: "Short summary",
  description: "Description",
  storage: "Storage guide",
  usage: "Usage notes",
  nutrition: "Nutrition notes",
  featured: "Feature on homepage",
  active: "Active / visible",
  seo_title: "SEO title",
  seo_description: "SEO description",
  pack: "Pack size",
  city: "City",
  area: "Locality / area",
  starts_at: "Start date & time",
  published: "Published",
  published_at: "Publish date & time",
  title: "Title",
  body: "Content",
  image: "Image path or URL",
  author: "Author",
  approved: "Approved for storefront",
  code: "Coupon code",
  kind: "Discount type",
  expires_at: "Expires at",
  usage_limit: "Total usage limit",
  per_customer: "Uses per customer",
  capacity: "Seat capacity",
  packs: "Packs per cycle",
  days: "Cycle length (days)",
  benefits: "Plan benefits",
  status: "Status",
  price: "Price in paise",
  sale_price: "Sale price in paise",
  cap: "Maximum discount in paise",
  charge: "Delivery charge in paise",
  minimum: "Minimum order in paise",
  amount: "Discount (paise or percent)",
  provider_plan: "Razorpay plan ID",
  frequency_days: "Frequency choices in days (comma-separated)",
  demo: "Illustrative development content",
  window: "Estimated delivery window",
  value: "Setting value (JSON)",
  sku: "SKU",
  pin: "PIN code",
};

export function fieldLabel(key: string) {
  if (labels[key]) return labels[key];
  const spaced = key.replaceAll("_", " ").replace(/\bid\b/gi, "ID");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export type AdminGroup = {
  key: string;
  label: string;
  badgeKeys?: string[];
  tabs?: { key: string; label: string }[];
};

export const adminWorkspaceNav: AdminGroup[] = [
  { key: "", label: "Overview" },
  {
    key: "orders",
    label: "Orders",
    badgeKeys: ["orders"],
    tabs: [
      { key: "orders", label: "Orders" },
      { key: "customers", label: "Customers" },
      { key: "transactions", label: "Payments" },
      { key: "refunds", label: "Refunds" },
    ],
  },
  {
    key: "products",
    label: "Products",
    tabs: [
      { key: "products", label: "Products" },
      { key: "categories", label: "Categories" },
      { key: "variants", label: "Packs & prices" },
    ],
  },
  {
    key: "inventory",
    label: "Inventory",
    badgeKeys: ["inventory"],
    tabs: [
      { key: "inventory", label: "Stock levels" },
      { key: "movements", label: "Stock history" },
    ],
  },
  {
    key: "subscriptions",
    label: "Subscriptions",
    tabs: [
      { key: "subscriptions", label: "Subscribers" },
      { key: "deliveries", label: "Deliveries" },
      { key: "plans", label: "Plans" },
    ],
  },
  {
    key: "enquiries",
    label: "Enquiries",
    badgeKeys: ["enquiries", "workshop-enquiries", "contact-enquiries"],
    tabs: [
      { key: "enquiries", label: "Bulk" },
      { key: "workshop-enquiries", label: "Workshops" },
      { key: "contact-enquiries", label: "Contact" },
    ],
  },
  {
    key: "delivery-zones",
    label: "Delivery & Coupons",
    tabs: [
      { key: "delivery-zones", label: "Delivery zones" },
      { key: "coupons", label: "Coupons" },
    ],
  },
  {
    key: "blog",
    label: "Content & Reviews",
    badgeKeys: ["reviews"],
    tabs: [
      { key: "blog", label: "Blog" },
      { key: "blog-categories", label: "Blog categories" },
      { key: "workshops", label: "Workshops" },
      { key: "reviews", label: "Reviews" },
      { key: "newsletter", label: "Newsletter" },
    ],
  },
  {
    key: "settings",
    label: "Settings",
    tabs: [
      { key: "settings", label: "Store settings" },
      { key: "audit", label: "Activity log" },
    ],
  },
];

export function findAdminGroup(tab: string): AdminGroup {
  return (
    adminWorkspaceNav.find(
      (g) => g.key === tab || g.tabs?.some((t) => t.key === tab),
    ) || adminWorkspaceNav[0]
  );
}
