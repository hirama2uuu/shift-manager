import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabaseAuth } from "./services/supabaseAuth";

type AuthStatus = "unconfigured" | "loading" | "signedOut" | "signedIn";

interface AuthValue {
  status: AuthStatus;
  busy: boolean;
  error: string;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(supabaseAuth ? "loading" : "unconfigured");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabaseAuth) return;
    let active = true;
    const { data: { subscription } } = supabaseAuth.auth.onAuthStateChange((_event, session) => {
      if (active) setStatus(session ? "signedIn" : "signedOut");
    });
    void supabaseAuth.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        setStatus(data.session ? "signedIn" : "signedOut");
        if (sessionError) setError("ログイン状態を確認できませんでした。ページを再読み込みしてください。");
      })
      .catch(() => {
        if (!active) return;
        setStatus("signedOut");
        setError("ログイン状態を確認できませんでした。ページを再読み込みしてください。");
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    if (!supabaseAuth || busy) return;
    setBusy(true);
    setError("");
    try {
      const { error: signInError } = await supabaseAuth.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/admin` },
      });
      if (signInError) throw signInError;
    } catch {
      setError("Googleログインを開始できませんでした。設定を確認して再試行してください。");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    if (!supabaseAuth || busy) return;
    setBusy(true);
    setError("");
    try {
      const { error: signOutError } = await supabaseAuth.auth.signOut({ scope: "local" });
      if (signOutError) throw signOutError;
    } catch {
      setError("ログアウトできませんでした。再試行してください。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthContext.Provider value={{ status, busy, error, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider is required");
  return value;
}
