const SUPABASE_URL = "https://hrmbohnxpfealdogrwwa.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SMjKErpKD_23mDZPVOgw1Q_zxC9uRSS";

export async function handleDeleteUserRequest(request) {
  if (request.method !== "POST") return jsonResponse(405, { error: "Метод не поддерживается." });
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return jsonResponse(503, { error: "На сервере не настроено удаление пользователей." });

  const accessToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!accessToken) return jsonResponse(401, { error: "Требуется войти в аккаунт администратора." });

  let body;
  try { body = await request.json(); } catch { return jsonResponse(400, { error: "Некорректный запрос." }); }
  const targetUserId = typeof body?.userId === "string" ? body.userId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetUserId)) {
    return jsonResponse(400, { error: "Не удалось определить пользователя." });
  }

  const callerResponse = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${accessToken}` },
  });
  if (!callerResponse.ok) return jsonResponse(401, { error: "Сессия истекла. Войдите снова." });
  const caller = await callerResponse.json();
  if (caller.id === targetUserId) return jsonResponse(400, { error: "Нельзя удалить собственный аккаунт из панели администратора." });

  const callerProfiles = await getProfiles(accessToken, caller.id);
  if (!callerProfiles) return jsonResponse(500, { error: "Не удалось проверить права администратора." });
  if (callerProfiles[0]?.role !== "admin") return jsonResponse(403, { error: "Недостаточно прав." });

  const targetProfiles = await getProfiles(accessToken, targetUserId);
  if (!targetProfiles) return jsonResponse(500, { error: "Не удалось проверить выбранный аккаунт." });
  if (!targetProfiles.length) return jsonResponse(404, { error: "Пользователь уже удалён или не найден." });
  if (targetProfiles[0].role === "admin") return jsonResponse(403, { error: "Удаление аккаунтов администраторов отключено." });

  const deleted = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(targetUserId)}`, {
    method: "DELETE",
    headers: serviceKeyHeaders(serviceKey),
  });
  if (!deleted.ok) {
    const details = await deleted.json().catch(() => ({}));
    return jsonResponse(deleted.status, { error: details.msg || details.message || "Не удалось удалить пользователя." });
  }
  return jsonResponse(200, { ok: true });
}

async function getProfiles(accessToken, userId) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=role`, {
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return response.ok ? response.json() : null;
}

function serviceKeyHeaders(serviceKey) {
  const headers = { apikey: serviceKey };
  if (!serviceKey.startsWith("sb_secret_")) headers.Authorization = `Bearer ${serviceKey}`;
  return headers;
}

function jsonResponse(status, data) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}
