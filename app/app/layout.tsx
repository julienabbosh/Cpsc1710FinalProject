import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yale’s Next Bite · Find your next meal",
  description:
    "A student-built dining assistant. Practical plates, personal preferences, and transparent nutrition estimates.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
