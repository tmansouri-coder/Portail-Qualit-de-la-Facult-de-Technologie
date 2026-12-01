import type {
  ActiveSurveysResponse,
  AdminDashboardResponse,
  ConcernStatus,
  PolicyLang,
  PortalMeta,
  PublicConcernTrack,
  PublicStatsResponse,
  SurveyInputMode,
  SurveyTemplate,
  SyncEventPayload,
} from '../types/portal';

const ADMIN_TOKEN_KEY = 'qp_admin_token';

export function getStoredAdminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }
  } catch {
    // ignore storage restriction
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === 'string'
        ? data.error
        : 'حدث خطأ أثناء الاتصال بالخادم.';
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchPortalMeta(): Promise<PortalMeta> {
  const res = await fetch('/api/portal-meta');
  return parseJson<PortalMeta>(res);
}

export async function fetchPublicStats(): Promise<PublicStatsResponse> {
  const res = await fetch('/api/stats');
  return parseJson<PublicStatsResponse>(res);
}

export async function fetchActiveSurveys(): Promise<ActiveSurveysResponse> {
  const res = await fetch('/api/surveys/active');
  return parseJson<ActiveSurveysResponse>(res);
}

export async function submitSurvey(payload: {
  surveyId?: string;
  type: string;
  dept: string;
  lvl: string;
  spec: string;
  studentCardId: string;
  scores: number[];
  note: string;
}): Promise<{ ok: boolean; id: string }> {
  const res = await fetch('/api/surveys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function submitConcern(payload: {
  type: string;
  dept: string;
  studentCardId: string;
  text: string;
}): Promise<{ ok: boolean; num: string; status: ConcernStatus }> {
  const res = await fetch('/api/concerns', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function trackConcern(num: string): Promise<PublicConcernTrack> {
  const res = await fetch(
    `/api/concerns/track/${encodeURIComponent(num.trim())}`
  );
  return parseJson<PublicConcernTrack>(res);
}

export async function submitSuggestion(payload: {
  area: string;
  text: string;
  from: string;
}): Promise<{ ok: boolean; id: string }> {
  const res = await fetch('/api/suggestions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function adminLogin(
  password: string
): Promise<{ ok: boolean; token: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJson(res);
}

export async function adminLogout(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined);
}

export async function fetchAdminDashboard(
  token: string
): Promise<AdminDashboardResponse> {
  const res = await fetch('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson<AdminDashboardResponse>(res);
}

export async function uploadUniversityLogo(
  token: string,
  dataUrl: string
): Promise<{ ok: boolean; meta: PortalMeta }> {
  const res = await fetch('/api/admin/logo', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl }),
  });
  return parseJson(res);
}

export async function deleteUniversityLogo(
  token: string
): Promise<{ ok: boolean; meta: PortalMeta }> {
  const res = await fetch('/api/admin/logo', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function uploadPolicyDocument(
  token: string,
  lang: PolicyLang,
  dataUrl: string,
  originalName: string
): Promise<{ ok: boolean; meta: PortalMeta }> {
  const res = await fetch(`/api/admin/policy-document/${lang}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl, originalName }),
  });
  return parseJson(res);
}

export async function deletePolicyDocument(
  token: string,
  lang: PolicyLang
): Promise<{ ok: boolean; meta: PortalMeta }> {
  const res = await fetch(`/api/admin/policy-document/${lang}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function updateSurveyActivation(
  token: string,
  enabledIds: string[]
): Promise<{
  ok: boolean;
  enabledSurveys: string[];
  surveyTemplates: SurveyTemplate[];
}> {
  const res = await fetch('/api/admin/surveys/activation', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ enabledIds }),
  });
  return parseJson(res);
}

export async function updateSurveyTemplate(
  token: string,
  id: string,
  payload: {
    title: string;
    items: string[];
    mode: SurveyInputMode;
  }
): Promise<{
  ok: boolean;
  surveyTemplates: SurveyTemplate[];
  enabledSurveys: string[];
  stats: PublicStatsResponse;
  surveys: AdminDashboardResponse['surveys'];
}> {
  const res = await fetch(
    `/api/admin/surveys/templates/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  return parseJson(res);
}

export async function updateConcernStatus(
  token: string,
  num: string,
  status: ConcernStatus,
  adminNote?: string
): Promise<void> {
  const res = await fetch(
    `/api/admin/concerns/${encodeURIComponent(num)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status, adminNote }),
    }
  );
  await parseJson(res);
}

export async function syncAndSavePortal(token: string): Promise<{
  ok: boolean;
  savedAt: string;
  stats: PublicStatsResponse;
  meta: PortalMeta;
}> {
  const res = await fetch('/api/admin/sync-save', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function downloadPortalBackup(token: string): Promise<void> {
  const res = await fetch('/api/admin/backup', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      typeof err?.error === 'string'
        ? err.error
        : 'تعذر تصدير النسخة الاحتياطية.'
    );
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `quality-portal-backup-${dateTag}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function restorePortalBackup(
  token: string,
  backupData: unknown
): Promise<{
  ok: boolean;
  savedAt: string;
  dashboard: AdminDashboardResponse;
}> {
  const res = await fetch('/api/admin/restore', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(backupData),
  });
  return parseJson(res);
}

export function subscribePortalSync(
  onSync: (payload: SyncEventPayload) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => undefined;
  }

  let hasConnectedOnce = false;
  const source = new EventSource('/api/sync/stream');

  source.addEventListener('sync', (ev) => {
    try {
      const payload = JSON.parse((ev as MessageEvent).data) as SyncEventPayload;
      if (payload.scope === 'connected') {
        if (hasConnectedOnce) {
          onSync({ scope: 'all', savedAt: payload.savedAt });
        }
        hasConnectedOnce = true;
        return;
      }
      onSync(payload);
    } catch {
      // ignore malformed event
    }
  });

  return () => {
    source.close();
  };
}
