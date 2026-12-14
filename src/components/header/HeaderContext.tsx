"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getHeaderConfigForPath } from "./header-config.mjs";
import { DEFAULT_HEADER_CONFIG, type HeaderConfig } from "./header-config-data";
import type { Initiative } from "@/components/forms/HamburgerContent";

type HeaderEntry = { path: string; config: HeaderConfig };
type HeaderContextValue = {
  entry: HeaderEntry | null;
  publish: (path: string, config: HeaderConfig) => void;
  clear: (path: string) => void;

  initiatives: Initiative[];
  isLoggedIn: boolean;
};

const HeaderContext = createContext<HeaderContextValue | null>(null);

export function HeaderProvider({ children, initialInitiatives = [], initialIsLoggedIn = false, }:
  { children: ReactNode; initialInitiatives?: Initiative[]; initialIsLoggedIn?: boolean; }) {

  const [entry, setEntry] = useState<HeaderEntry | null>(null);

  const [initiatives, setInitiatives] = useState(initialInitiatives);
  const [isLoggedIn, setIsLoggedIn] = useState(initialIsLoggedIn);

  const publish = useCallback((path: string, config: HeaderConfig) => {
    setEntry({ path, config });
  }, []);

  const clear = useCallback((path: string) => {
    setEntry((current) => current?.path === path ? null : current);
  }, []);

  const value = useMemo(
    () => ({ entry, publish, clear, initiatives, isLoggedIn }),
    [entry, publish, clear, initiatives, isLoggedIn],
  );

  return (
    <HeaderContext.Provider value={value}>
      {children}
    </HeaderContext.Provider>
  );
}

function useHeaderContext() {
  const context = useContext(HeaderContext);
  if (!context) throw new Error("HeaderProvider fehlt");
  return context;
}

export function useHeaderConfig(pathname: string): HeaderConfig {
  const { entry } = useHeaderContext();
  return getHeaderConfigForPath(entry, pathname) ?? DEFAULT_HEADER_CONFIG;
}

/** Publish serializable page data to the persistent root-layout header. */
export function HeaderConfigPublisher({
  path,
  config,
}: {
  path: string;
  config: HeaderConfig;
}) {
  const { publish, clear } = useHeaderContext();

  useEffect(() => {
    publish(path, config);
    return () => clear(path);
  }, [path, config, publish, clear]);

  return null;
}

export function useHeaderData() {
  const { initiatives, isLoggedIn } = useHeaderContext();

  return { initiatives, isLoggedIn };
}
