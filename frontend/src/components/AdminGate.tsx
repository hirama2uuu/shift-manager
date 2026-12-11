import { Outlet } from "react-router-dom";
import { useAuth } from "../AuthContext";
import { Button, Card } from "./UI";
import { AdminMeCheck } from "./AdminMeCheck";

export function AdminGate() {
  const { status, busy, error, signInWithGoogle } = useAuth();

  if (status === "loading") {
    return <div className="page-container" role="status">ログイン状態を確認中…</div>;
  }

  if (status !== "signedIn") {
    return (
      <div className="page-container narrow">
        <Card className="admin-login-card">
          <h1>管理者ログイン</h1>
          {status === "unconfigured" ? (
            <p>Supabaseの公開用設定を frontend/.env.local に入力してください。</p>
          ) : (
            <Button onClick={() => void signInWithGoogle()} disabled={busy}>
              {busy ? "Googleログインを開始中…" : "Googleでログイン"}
            </Button>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
        </Card>
      </div>
    );
  }

  return <>{error && <div className="warning-strip" role="alert">{error}</div>}<AdminMeCheck /><Outlet /></>;
}
