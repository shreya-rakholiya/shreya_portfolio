import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "../context/ThemeContext";

export const metadata: Metadata = {
  title: "Shreya Rakholiya — Backend Developer",
  description:
    "I build REST APIs, real-time servers, async job queues, AI integrations, and workflow automation that ship to production and scale.",
  icons: {
    icon: "/shreya.jpeg",
    shortcut: "/shreya.jpeg",
    apple: "/shreya.jpeg",
  },
  openGraph: {
    title: "Shreya Rakholiya — Backend Developer",
    description:
      "I build REST APIs, real-time servers, async job queues, AI integrations, and workflow automation that ship to production and scale.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <head>
        <link rel="icon" href="/shreya.jpeg?v=2" type="image/jpeg" sizes="any" />
        <link rel="shortcut icon" href="/shreya.jpeg?v=2" type="image/jpeg" />
        <link rel="apple-touch-icon" href="/shreya.jpeg?v=2" />
        <link rel="preload" as="fetch" href="/models/shreya.vrm" crossOrigin="anonymous" />
        <link rel="preload" as="image" href="/images/scene/statue-palm.png" crossOrigin="anonymous" />
        <link rel="preload" as="image" href="/images/scene/statue-right.png" crossOrigin="anonymous" />
      </head>
      <body
        suppressHydrationWarning
        className="font-sans bg-background text-foreground antialiased selection:bg-cyan-500 selection:text-black transition-colors duration-300"
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
