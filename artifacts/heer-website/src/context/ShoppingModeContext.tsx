import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/lib/supabase";

interface ShoppingModeContextValue {
  isShoppingMode: boolean;
  loading: boolean;
}

const ShoppingModeContext = createContext<ShoppingModeContextValue>({
  isShoppingMode: false,
  loading: true,
});

let cachedValue: boolean | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60_000;

export function ShoppingModeProvider({ children }: { children: ReactNode }) {
  const [isShoppingMode, setIsShoppingMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchShoppingMode() {
      const now = Date.now();
      if (cachedValue !== null && now - cacheTimestamp < CACHE_TTL_MS) {
        setIsShoppingMode(cachedValue);
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("settings")
          .select("key, value")
          .eq("key", "shopping_mode")
          .maybeSingle() as { data: { key: string; value: string } | null; error: unknown };

        if (error) {
          console.warn("Could not fetch shopping_mode setting:", (error as { message?: string })?.message);
          setIsShoppingMode(false);
        } else {
          const val = data?.value === "on";
          cachedValue = val;
          cacheTimestamp = now;
          setIsShoppingMode(val);
        }
      } catch (err) {
        console.warn("Shopping mode fetch failed:", err);
        setIsShoppingMode(false);
      } finally {
        setLoading(false);
      }
    }

    fetchShoppingMode();
  }, []);

  return (
    <ShoppingModeContext.Provider value={{ isShoppingMode, loading }}>
      {children}
    </ShoppingModeContext.Provider>
  );
}

export function useShoppingMode() {
  return useContext(ShoppingModeContext);
}
