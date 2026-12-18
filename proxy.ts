import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
export async function proxy(req: NextRequest) {
  const cookies = req.cookies.getAll();
  const hasSb = cookies.some((c) => c.name.startsWith("sb-"));
  const hasLocal = cookies.some((c) => c.name === "greeni_session");
  const path = req.nextUrl.pathname;
  if (
    (path === "/admin" || path.startsWith("/admin/")) &&
    !hasSb &&
    !hasLocal
  ) {
    const dest = req.nextUrl.clone();
    dest.pathname = "/login";
    dest.search = "?next=" + encodeURIComponent(path);
    return NextResponse.redirect(dest);
  }
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    !hasSb
  )
    return NextResponse.next();
  let res = NextResponse.next({ request: req });
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll(values) {
          for (const v of values) req.cookies.set(v.name, v.value);
          res = NextResponse.next({ request: req });
          for (const v of values) res.cookies.set(v.name, v.value, v.options);
        },
      },
    },
  );
  await client.auth.getClaims();
  return res;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|images/|logos/|icon.svg|api/webhooks|api/maintenance).*)",
  ],
};
