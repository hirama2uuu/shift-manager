import { supabaseAuth } from "./supabaseAuth";

export interface AdminMeResult {
  status: number;
  userId: string;
}

export class AdminMeError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "AdminMeError";
  }
}

export async function getAdminMe(signal?: AbortSignal): Promise<AdminMeResult> {
  if (!supabaseAuth) throw new AdminMeError("Supabaseの設定がありません。");

  const { data, error } = await supabaseAuth.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new AdminMeError("ログイン状態を確認できませんでした。再ログインしてください。");
  }
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");

  let response: Response;
  try {
    response = await fetch("/api/admin/me", {
      method: "GET",
      headers: { Authorization: `Bearer ${data.session.access_token}` },
      signal,
    });
  } catch (cause) {
    if (signal?.aborted) throw cause;
    throw new AdminMeError("Spring Boot APIに接続できませんでした。");
  }

  if (!response.ok) {
    throw new AdminMeError(
      response.status === 401 || response.status === 403
        ? "APIで認証が確認されませんでした。"
        : "認証確認APIの呼び出しに失敗しました。",
      response.status,
    );
  }

  // The current Spring Boot endpoint returns a plain String, not a JSON object.
  const userId = (await response.text()).trim().replace(/^"(.*)"$/, "$1");
  if (!userId) throw new AdminMeError("API応答にユーザーIDがありません。", response.status);
  return { status: response.status, userId };
}
