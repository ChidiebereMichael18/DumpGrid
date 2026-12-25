import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
});

export const viewport = {
  themeColor: "#0c0c0e",
  width: "device-width",
  initialScale: 1,
};

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "https://dump-grid-git-main-codewithmike-jpgs-projects.vercel.app";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: "DumpGrid — Photo Grid Maker",
  description:
    "Fast, client-side photo grid maker for 9:16 stories, IG posts, and monthly photo dumps. No login required.",
  applicationName: "DumpGrid",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "DumpGrid",
  },
  icons: {
    icon: [{ url: "/logo.svg", type: "image/svg+xml" }],
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
  openGraph: {
    title: "DumpGrid — Photo Grid Maker",
    description:
      "Select multiple photos, pick any layout & aspect ratio (9:16, 4:5, 1:1, 16:9), and download crisp HD grids instantly.",
    type: "website",
    siteName: "DumpGrid",
  },
  twitter: {
    card: "summary_large_image",
    title: "DumpGrid — Photo Grid Maker",
    description:
      "Fast, clean photo grid maker for 9:16 stories, IG posts, and photo dumps. No login.",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${plusJakarta.variable} antialiased font-sans`}
        style={{
          fontFamily: "'Plus Jakarta Sans', var(--font-plus-jakarta), sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
