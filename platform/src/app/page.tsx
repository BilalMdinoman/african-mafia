import { createClient } from "@/lib/supabase/server";
import Script from "next/script";
import { readFileSync } from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

function signLabel(cleared: boolean) {
  return cleared ? "Open desk" : "Sign in";
}

function scrubLandingTokens(html: string): string {
  const fallbacks: Record<string, string> = {
    "{{AM_SIGN_LABEL}}": "Sign in",
    "{{AM_SIGN_HREF}}": "/login",
    "{{AM_JOIN_DISPLAY}}": "inline-flex",
    "{{AM_FOOTER_TAG}}": "Desk build · local Jan 2026",
  };
  return html.replace(/\{\{[A-Z0-9_]+\}\}/g, (token) => fallbacks[token] ?? "");
}

function extractBodyInner(html: string) {
  const m = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  return m?.[1] ?? html;
}

export default async function PublicLandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let cleared = false;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("standing, role")
      .eq("id", user.id)
      .maybeSingle();
    cleared =
      profile?.standing === "cleared" ||
      profile?.role === "founder" ||
      profile?.role === "admin";
  }

  const signedIn = Boolean(user);
  const joinDisplay = signedIn ? "none" : "inline-flex";
  const signHref = signedIn && cleared ? "/app" : "/login";
  const signLabelText = signedIn ? signLabel(cleared) : "Sign in";
  const footerTag = signedIn
    ? cleared
      ? "Member session · Open desk ready"
      : "Signed in · clearance pending"
    : "Desk build · local Jan 2026";

  let html = readFileSync(path.join(process.cwd(), "public/landing-template.html"), "utf8");
  html = html.replaceAll("{{AM_JOIN_DISPLAY}}", joinDisplay);
  html = html.replaceAll("{{AM_SIGN_HREF}}", signHref);
  html = html.replaceAll("{{AM_SIGN_LABEL}}", signLabelText);
  html = html.replaceAll("{{AM_FOOTER_TAG}}", footerTag);
  html = scrubLandingTokens(html);

  let bodyInner = extractBodyInner(html);
  bodyInner = bodyInner.replace(/<script[\s\S]*?<\/script>/gi, "");

  return (
  <>
      <link rel="stylesheet" href="/assets/css/site.css?v=7" />
      <div dangerouslySetInnerHTML={{ __html: bodyInner }} suppressHydrationWarning />
      <Script id="am-cta" strategy="beforeInteractive">
        {`window.__AM_CTA__=${JSON.stringify({ signedIn, cleared })};`}
      </Script>
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js" strategy="lazyOnload" />
      <Script
        src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"
        strategy="lazyOnload"
      />
      <Script
        src="https://cdn.jsdelivr.net/npm/@studio-freight/lenis@1.0.42/dist/lenis.min.js"
        strategy="lazyOnload"
      />
      <Script src="/assets/js/main.js?v=11" strategy="lazyOnload" />
    </>
  );
}