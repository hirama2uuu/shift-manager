import { useEffect, useState } from "react";
import { AdminMeError, getAdminMe, type AdminMeResult } from "../services/adminMeService";

type CheckState =
  | { kind: "loading" }
  | { kind: "success"; result: AdminMeResult }
  | { kind: "error"; message: string; status?: number };

export function AdminMeCheck() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CheckState>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: "loading" });
    void getAdminMe(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setState({ kind: "success", result });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          kind: "error",
          message: error instanceof AdminMeError ? error.message : "認証確認に失敗しました。",
          status: error instanceof AdminMeError ? error.status : undefined,
        });
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="admin-api-check" role="status" aria-live="polite">
      <strong>認証APIテスト</strong>
      {state.kind === "loading" && <span>確認中…</span>}
      {state.kind === "success" && (
        <span>HTTP {state.result.status} · ユーザーID: {state.result.userId}</span>
      )}
      {state.kind === "error" && (
        <>
          <span>HTTP {state.status ?? "—"} · {state.message}</span>
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>再試行</button>
        </>
      )}
    </div>
  );
}
