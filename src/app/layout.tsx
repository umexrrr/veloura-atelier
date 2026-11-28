import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "VELOURA ATELIER | Luxury Hair, Skin, Bridal & Grooming Salon",
  description:
    "An international-standard beauty and grooming house. Book appointments online, explore digital service menus, memberships, and loyalty rewards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} h-full scroll-smooth antialiased`}
    >
      <body className="min-h-full bg-[#F7F1E8] text-[#3B2A24] font-sans selection:bg-[#E8C8C4] selection:text-[#3B2A24]">
        {children}
      </body>
    </html>
  );
}
