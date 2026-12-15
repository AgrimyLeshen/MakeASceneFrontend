// Root server loader for session, initiatives and API-backed filter pools.
import AppShell from "@/components/header/AppShell";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { getFilterPools, getUserInitiatives, hasValidSession } from "@/lib/userData";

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

  const [initiatives, filterPools] = isLoggedIn
    ? await Promise.all([getUserInitiatives(1, 20), getFilterPools()])
    : [[], { tags: [], locations: [] }];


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
          filterPools={filterPools}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
