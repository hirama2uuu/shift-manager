import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { shiftService } from "./services";
import type { StoreData } from "./types";

interface AppValue {
  data: StoreData | null;
  refresh: () => Promise<void>;
  run: <T>(task: () => Promise<T>, message?: string) => Promise<T | undefined>;
  notice: string;
  clearNotice: () => void;
}
const Context = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoreData | null>(null);
  const [notice, setNotice] = useState("");
  const refresh = async () => setData(await shiftService.getSnapshot());
  useEffect(() => {
    void refresh();
  }, []);
  const run: AppValue["run"] = async (task, message) => {
    try {
      const result = await task();
      await refresh();
      if (message) setNotice(message);
      return result;
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "操作に失敗しました。",
      );
      return undefined;
    }
  };
  return (
    <Context.Provider
      value={{ data, refresh, run, notice, clearNotice: () => setNotice("") }}
    >
      {children}
    </Context.Provider>
  );
}
export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error("AppProvider is required");
  return value;
}
