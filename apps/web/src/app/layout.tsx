import "../design/tokens.css";
import "../styles/base.css";
import "../styles/ui.css";
import "../styles/site.css";
import "../styles/pages.css";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { ConfigProvider } from "../components/providers";
import { Footer } from "../components/footer";
import { Nav } from "../components/nav";
import { NetworkStatus, StatusDotPending } from "../components/network-status";
import { ToastProvider } from "../components/ui/toast";
import { SITE_DESCRIPTION, SITE_TITLE } from "../content/copy";
import { loadConfigFromProcess } from "../lib/config";
import { content } from "../lib/content";
import { fontClasses } from "./fonts";

export async function generateMetadata(): Promise<Metadata> {
  const { siteUrl } = loadConfigFromProcess();
  const image = { url: "/og.png", width: 1200, height: 630, alt: "Sluice: builders get paid, agents pay per request" };
  return {
    ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
    title: { default: SITE_TITLE, template: `%s · ${SITE_TITLE}` },
    description: SITE_DESCRIPTION,
    openGraph: { title: SITE_TITLE, description: SITE_DESCRIPTION, type: "website", siteName: SITE_TITLE, images: [image] },
    twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: [image] },
    icons: { icon: "/icon.svg" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8f4fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0a121c" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Every page is rendered per request, because the Content Security Policy carries a fresh nonce (src/proxy.ts).
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const config = loadConfigFromProcess();
  return (
    // The script in <head> may set data-theme on <html> before React reads the page, which is expected.
    <html lang="en" className={fontClasses} suppressHydrationWarning>
      <head>
        <script src="/theme-init.js" nonce={nonce} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to the content
        </a>
        <ConfigProvider config={config}>
          <ToastProvider>
            <Nav
              status={
                <Suspense fallback={<StatusDotPending />}>
                  <NetworkStatus />
                </Suspense>
              }
            />
            <main id="main">{children}</main>
            <Footer
              repoUrl={config.repoUrl}
              deployed={content.evidence.rows.some((r) => r.network === "mainnet" && r.event === "Deployed")}
              contracts={{ router: config.router, vault: config.vault, network: config.network }}
            />
          </ToastProvider>
        </ConfigProvider>
      </body>
    </html>
  );
}
