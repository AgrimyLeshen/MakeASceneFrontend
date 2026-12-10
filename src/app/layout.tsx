import AppShell from "@/components/header/AppShell";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import {getUserInitiatives, hasValidSession,} from "@/lib/initiativesAPI";

const inter = Inter({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "MakeAScene",
    template: "%s | MakeAScene",
  },
  description: "Beschreibung deiner App",
};

export default async function RootLayout({children}: Readonly<{ children: React.ReactNode }>) {

  const isLoggedIn = await hasValidSession();

  const initiatives = isLoggedIn
    ? await getUserInitiatives(1, 20)
    : [];


  return (
    <html lang="de" className={inter.variable}>
      <body>
        <AppShell
          initiatives={initiatives.map((item) => ({
            id: String(item.id),
            name: item.name,
            pfpSrc: item.picture || undefined,
          }))}
          isLoggedIn={isLoggedIn}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
