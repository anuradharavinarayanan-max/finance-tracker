import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AnuSpends — Personal finance, made clear",
  description: "Track your spending and understand where your money goes.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
