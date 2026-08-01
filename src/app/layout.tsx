import type { Metadata } from "next";
import { Orbitron, Caveat, Space_Mono } from "next/font/google";
import "./globals.css";

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
});

const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  variable: "--font-mono",
  subsets: ["latin"],
});

const siteUrl = "https://azka-portfolio.my.id";

export const metadata: Metadata = {
  title: "Azka Labib | Full Stack Developer Portfolio",
  description:
    "Azka Labib is a Full Stack Developer specializing in Next.js, Laravel, React, and modern web technologies. Explore projects, skills, and get in touch for collaboration.",
  keywords: [
    "Azka Labib",
    "Full Stack Developer",
    "Web Developer",
    "Next.js",
    "Laravel",
    "React",
    "Portfolio",
    "Frontend Developer",
    "Backend Developer",
  ],
  authors: [{ name: "Azka Labib", url: siteUrl }],
  creator: "Azka Labib",
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Azka Labib Portfolio",
    title: "Azka Labib | Full Stack Developer Portfolio",
    description:
      "Full Stack Developer specializing in Next.js, Laravel, React, and modern web technologies. Explore projects, skills, and get in touch.",
    images: [
      {
        url: "/img/image.png",
        width: 1200,
        height: 630,
        alt: "Azka Labib - Full Stack Developer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Azka Labib | Full Stack Developer Portfolio",
    description:
      "Full Stack Developer specializing in Next.js, Laravel, React, and modern web technologies.",
    images: ["/img/image.png"],
  },
  other: {
    "theme-color": "#000000",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${orbitron.variable} ${caveat.variable} ${spaceMono.variable} h-full antialiased overflow-x-hidden`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: "Azka Labib",
              url: siteUrl,
              jobTitle: "Full Stack Developer",
              sameAs: [
                "https://github.com/azka13labib-ops",
                "https://www.linkedin.com/in/azka-labib-abdillah-zain-07797738a/",
              ],
              knowsAbout: [
                "Next.js",
                "Laravel",
                "React",
                "Tailwind CSS",
                "TypeScript",
                "Node.js",
                "PostgreSQL",
              ],
            }),
          }}
        />
        {/* Preload LCP hero image at highest priority */}
        <link
          rel="preload"
          href="/img/image.png"
          as="image"
          fetchPriority="high"
        />
      </head>
      <body className="min-h-full flex flex-col bg-black text-white selection:bg-[#FB64B6] selection:text-black overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}


