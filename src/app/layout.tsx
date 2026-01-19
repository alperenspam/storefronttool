import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Joyolabs Storefront Generator",
  description: "Generate localized App Store screenshots with AI",
  icons: {
    icon: "/joyolabs-logo (1).png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
