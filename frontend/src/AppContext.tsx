import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { shiftService } from "./services";
import type { StoreData } from "./types";

interface AppValue {
  data: StoreData | null;
  refresh: () => Promise<boolean>;
  run: <T>(task: () => Promise<T>, message?: string) => Promise<T | undefined>;
  isLoading: boolean;
  isSaving: boolean;
  loadError: string;
  saveError: string;
  notice: string;
  clearNotice: () => void;
}
const Context = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const apiAvailability = /^\/recruitments\/\d+\/availability$/.test(location.pathname) &&
    new URLSearchParams(location.search).get("demo") !== "1";
  const [data, setData] = useState<StoreData | null>(null);
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(
    location.pathname !== "/" && location.pathname !== "/recruitments" && !apiAvailability,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);
  const requestId = useRef(0);
  const errorMessage = (error: unknown) =>
    error instanceof Error ? error.message : "通信に失敗しました。";
  const refresh = async (): Promise<boolean> => {
    const current = ++requestId.current;
    setIsLoading(true);
    try {
      const snapshot = await shiftService.getSnapshot();
      if (current === requestId.current) {
        setData(snapshot);
        setLoadError("");
      }
      return true;
    } catch (error) {
      if (current === requestId.current) setLoadError(errorMessage(error));
      return false;
    } finally {
      if (current === requestId.current) setIsLoading(false);
    }
  };
  useEffect(() => {
    // API-backed public reads do not need the legacy all-data Mock snapshot.
    if (location.pathname === "/" || location.pathname === "/recruitments" || apiAvailability) {
      requestId.current += 1;
      setIsLoading(false);
      return;
    }
    if (!data) void refresh();
  }, [location.pathname, location.search]);
  const run: AppValue["run"] = async (task, message) => {
    if (savingRef.current) return undefined;
    savingRef.current = true;
    setIsSaving(true);
    setSaveError("");
    let result: Awaited<ReturnType<typeof task>>;
    try {
      result = await task();
    } catch (error) {
      const message = errorMessage(error);
      setSaveError(message);
      setNotice(message);
      savingRef.current = false;
      setIsSaving(false);
      return undefined;
    }
    // A successful write must never be reported as failed because the read failed.
    const refreshed = await refresh();
    setNotice(
      refreshed
        ? (message ?? "")
        : "保存しました。最新情報を取得できませんでした。再試行してください。",
    );
    savingRef.current = false;
    setIsSaving(false);
    return result;
  };
  return (
    <Context.Provider
      value={{
        data, refresh, run, isLoading, isSaving, loadError, saveError,
        notice, clearNotice: () => setNotice(""),
      }}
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
