import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rentflow | Cashless rent collections",
  description: "A working demo for flexible, cashless rent payments.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
