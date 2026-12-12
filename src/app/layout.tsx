import type { Metadata } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ThemeProvider } from "./theme-provider";
import { WebVitals } from "@/components/WebVitals";
import { Analytics } from "@/components/analytics";

const body = localFont({
  src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
  variable: "--font-body",
});
const display = localFont({
  src: "../../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.guayaquil.app"),
  title: {
    default: "Guayaquil | Eventos, shows y conciertos en la ciudad",
    template: "%s | Guayaquil",
  },
  description:
    "Descubre los eventos, conciertos y shows más destacados de Guayaquil. La agenda cultural de la ciudad, en un solo lugar.",
  applicationName: "Guayaquil",
  keywords: [
    "eventos Guayaquil",
    "conciertos Guayaquil",
    "shows Guayaquil",
    "qué hacer en Guayaquil",
    "agenda cultural Guayaquil",
  ],
  openGraph: {
    siteName: "Guayaquil",
    type: "website",
    locale: "es_EC",
    url: "https://www.guayaquil.app",
    images: [{ url: "/portada.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  verification: {
    google: "pzLChC3XsCNZpXUcP4jBhm83YPDTt5x9vvdvlQ8QuVg",
  },
  other: {
    "google-adsense-account": "ca-pub-9957192797804577",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-EC"
      className={body.variable + " " + display.variable}
      suppressHydrationWarning
    >
      <body>
        <a href="#contenido" className="sr-only focus:not-sr-only">
          Saltar al contenido
        </a>
        {process.env.VERCEL_ENV === "production" && (
          <>
            {/* Google tag (gtag.js) - GA4 */}
            <Script
              src="https://www.googletagmanager.com/gtag/js?id=G-XZ3LY3G0C7"
              strategy="afterInteractive"
            />
            <Script id="gtag-init" strategy="afterInteractive">
              {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-XZ3LY3G0C7', {
                page_location: location.origin+location.pathname,
                page_referrer: document.referrer.split(/[?#]/)[0]
              });
            `}
            </Script>
            {/* Google AdSense */}
            <Script
              id="adsbygoogle"
              src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9957192797804577"
              strategy="lazyOnload"
              crossOrigin="anonymous"
              async
            />
          </>
        )}
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <Analytics />
          {process.env.VERCEL_ENV === "production" && <WebVitals />}
          <Header />
          <main id="contenido">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
