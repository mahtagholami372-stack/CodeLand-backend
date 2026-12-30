import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Copy,
  Download,
  Lock,
  Play,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type { ApiEndpointDoc, HttpMethod } from '../server/openapi';
const LearningSystemPreview = React.lazy(() =>
  import('./components/LearningSystemPreview').then((module) => ({
    default: module.LearningSystemPreview,
  })),
);

interface DocsMetaResponse {
  title: string;
  persianTitle: string;
  version: string;
  prodBaseUrl: string;
  localBaseUrl: string;
  endpoints: ApiEndpointDoc[];
}

const METHOD_COLOR: Record<HttpMethod, string> = {
  GET: 'text-emerald-600',
  POST: 'text-sky-600',
  PUT: 'text-amber-600',
  PATCH: 'text-orange-600',
  DELETE: 'text-rose-600',
};

const METHOD_BG: Record<HttpMethod, string> = {
  GET: 'bg-emerald-600',
  POST: 'bg-sky-600',
  PUT: 'bg-amber-600',
  PATCH: 'bg-orange-600',
  DELETE: 'bg-rose-600',
};

export function App() {
  const [workspaceMode, setWorkspaceMode] = useState<'preview' | 'docs'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'docs') return 'docs';
    }
    return 'preview';
  });

  const [meta, setMeta] = useState<DocsMetaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedView, setSelectedView] = useState<'overview' | string>('overview');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [exportOpen, setExportOpen] = useState(false);

  // Shared Bearer token and browser Admin Session state (purely in-memory CSRF; cookie is HttpOnly)
  const [bearerToken, setBearerToken] = useState<string>('');
  const [adminKey, setAdminKey] = useState<string>('');
  const [adminCsrfToken, setAdminCsrfToken] = useState<string | null>(null);
  const [adminSessionConfigured, setAdminSessionConfigured] = useState<boolean>(true);
  const [adminAuthLoading, setAdminAuthLoading] = useState<boolean>(false);
  const [adminAuthMessage, setAdminAuthMessage] = useState<string | null>(null);

  // Try-it-out state for active endpoint
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [bodyText, setBodyText] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [liveResponse, setLiveResponse] = useState<{
    status: number;
    statusText: string;
    durationMs: number;
    body: string;
  } | null>(null);
  const [copiedResponse, setCopiedResponse] = useState(false);

  const refreshAdminSession = () => {
    fetch('/api/v1/admin/auth/session', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            configured?: boolean;
            authenticated?: boolean;
            csrfToken?: string | null;
          } | null
        ) => {
          if (!data) return;
          setAdminSessionConfigured(Boolean(data.configured));
          setAdminCsrfToken(data.authenticated && data.csrfToken ? data.csrfToken : null);
        }
      )
      .catch(() => {
        // ignore passive session probe error
      });
  };

  useEffect(() => {
    fetch('/api/v1/docs-meta')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<DocsMetaResponse>;
      })
      .then((data) => {
        setMeta(data);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load API docs');
      })
      .finally(() => setLoading(false));
    refreshAdminSession();
  }, []);

  const groupedEndpoints = useMemo(() => {
    if (!meta) return [];
    const map = new Map<string, ApiEndpointDoc[]>();
    for (const ep of meta.endpoints) {
      const list = map.get(ep.group) || [];
      list.push(ep);
      map.set(ep.group, list);
    }
    return Array.from(map.entries());
  }, [meta]);

  const activeEndpoint = useMemo(() => {
    if (!meta || selectedView === 'overview') return null;
    return meta.endpoints.find((e) => e.id === selectedView) || null;
  }, [meta, selectedView]);

  const selectEndpoint = (ep: ApiEndpointDoc) => {
    setSelectedView(ep.id);
    setLiveResponse(null);
    const nextParams: Record<string, string> = {};
    for (const p of ep.params || []) {
      nextParams[p.name] = p.example;
    }
    setParamValues(nextParams);
    setBodyText(ep.requestBodyExample ? JSON.stringify(ep.requestBodyExample, null, 2) : '');
    setExportOpen(false);
  };

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const buildResolvedUrl = (ep: ApiEndpointDoc) => {
    let resolvedPath = ep.path;
    const queryPairs: string[] = [];

    for (const p of ep.params || []) {
      const val = (paramValues[p.name] ?? '').trim();
      if (p.in === 'path') {
        resolvedPath = resolvedPath.replace(`{${p.name}}`, encodeURIComponent(val || p.example));
      } else if (p.in === 'query' && val) {
        queryPairs.push(`${encodeURIComponent(p.name)}=${encodeURIComponent(val)}`);
      }
    }

    return queryPairs.length > 0 ? `${resolvedPath}?${queryPairs.join('&')}` : resolvedPath;
  };

  const handleAdminLogin = async () => {
    const trimmed = adminKey.trim();
    if (!trimmed) {
      setAdminAuthMessage('Enter server CODELAND_ADMIN_API_KEY to sign in.');
      return;
    }
    setAdminAuthLoading(true);
    setAdminAuthMessage(null);
    try {
      const res = await fetch('/api/v1/admin/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminKey: trimmed }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        csrfToken?: string;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.csrfToken) {
        setAdminAuthMessage(data.error || `Admin login failed (HTTP ${res.status}).`);
        return;
      }
      setAdminCsrfToken(data.csrfToken);
      setAdminKey('');
      setAdminAuthMessage('HttpOnly Admin Session active (key cleared from input).');
    } catch (err) {
      setAdminAuthMessage(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    setAdminAuthLoading(true);
    setAdminAuthMessage(null);
    try {
      await fetch('/api/v1/admin/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: adminCsrfToken ? { 'X-CSRF-Token': adminCsrfToken } : {},
      });
      setAdminCsrfToken(null);
      setAdminAuthMessage('Admin session signed out.');
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleSendRequest = async () => {
    if (!activeEndpoint) return;
    setSending(true);
    const started = performance.now();

    try {
      const url = buildResolvedUrl(activeEndpoint);
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (bearerToken.trim()) {
        headers.Authorization = `Bearer ${bearerToken.trim()}`;
      }
      if (activeEndpoint.requiresAdmin) {
        if (adminKey.trim()) {
          headers['X-Admin-Key'] = adminKey.trim();
        } else if (adminCsrfToken) {
          headers['X-CSRF-Token'] = adminCsrfToken;
        }
      } else if (activeEndpoint.id === 'admin_auth_logout' && adminCsrfToken) {
        headers['X-CSRF-Token'] = adminCsrfToken;
      }

      const init: RequestInit = {
        method: activeEndpoint.method,
        credentials: 'same-origin',
        headers,
      };

      if (['POST', 'PUT', 'PATCH'].includes(activeEndpoint.method) && bodyText.trim()) {
        headers['Content-Type'] = 'application/json';
        init.body = bodyText;
      }

      const res = await fetch(url, init);
      const rawText = await res.text();
      const durationMs = Math.round(performance.now() - started);

      let formatted = rawText;
      try {
        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        formatted = JSON.stringify(parsed, null, 2);
        // Automatically capture Bearer token if returned from login/register/refresh
        if (typeof parsed.token === 'string' && parsed.token) {
          setBearerToken(parsed.token);
        }
        if (activeEndpoint.id === 'admin_auth_login' && typeof parsed.csrfToken === 'string') {
          setAdminCsrfToken(parsed.csrfToken);
        }
        if (activeEndpoint.id === 'admin_auth_logout' && res.ok) {
          setAdminCsrfToken(null);
        }
      } catch {
        // leave plain text
      }

      setLiveResponse({
        status: res.status,
        statusText: res.statusText,
        durationMs,
        body: formatted,
      });
    } catch (err) {
      const durationMs = Math.round(performance.now() - started);
      setLiveResponse({
        status: 0,
        statusText: 'Network Error',
        durationMs,
        body: err instanceof Error ? err.message : 'Request failed',
      });
    } finally {
      setSending(false);
    }
  };

  const handleCopyResponse = async () => {
    if (!liveResponse) return;
    try {
      await navigator.clipboard.writeText(liveResponse.body);
      setCopiedResponse(true);
      setTimeout(() => setCopiedResponse(false), 1600);
    } catch {
      // ignore clipboard restriction
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-sm text-slate-500">
        Loading Code Land API Documentation...
      </div>
    );
  }

  if (error || !meta) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="max-w-md border border-rose-200 bg-rose-50 text-rose-700 rounded-lg p-4 text-sm">
          {error || 'Could not load API documentation metadata.'}
        </div>
      </div>
    );
  }

  if (workspaceMode === 'preview') {
    return (
      <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center">در حال بارگذاری...</div>}>
        <LearningSystemPreview onSwitchToDocs={() => setWorkspaceMode('docs')} />
      </React.Suspense>
    );
  }

  return (
    <div className="min-h-screen flex bg-white text-slate-900" dir="ltr">
      {/* Left Sidebar (Stoplight / Scramble style) */}
      <aside className="w-72 shrink-0 border-r border-slate-200 bg-slate-50/70 flex flex-col h-screen sticky top-0">
        {/* Brand Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-6 h-6 rounded bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Terminal className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-sm text-slate-900 truncate">
              Code Land
            </span>
          </div>
          <button
            type="button"
            onClick={() => setWorkspaceMode('preview')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-[11px] font-medium text-white cursor-pointer shrink-0"
          >
            <Sparkles className="w-3 h-3" />
            <span>App Preview</span>
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-2">
          <button
            type="button"
            onClick={() => {
              setSelectedView('overview');
              setExportOpen(false);
            }}
            className={`w-full text-left px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
              selectedView === 'overview'
                ? 'bg-sky-100/80 text-sky-900'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Overview
          </button>

          <div className="px-4 pt-4 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            ENDPOINTS
          </div>

          <div className="space-y-0.5">
            {groupedEndpoints.map(([group, endpoints]) => {
              const isCollapsed = Boolean(collapsedGroups[group]);
              return (
                <div key={group}>
                  <button
                    type="button"
                    onClick={() => toggleGroup(group)}
                    className="w-full px-4 py-2 flex items-center justify-between text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <span className="truncate">{group}</span>
                    {isCollapsed ? (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {!isCollapsed && (
                    <div className="space-y-0.5 pb-1">
                      {endpoints.map((ep) => {
                        const isSelected = selectedView === ep.id;
                        return (
                          <button
                            key={ep.id}
                            type="button"
                            onClick={() => selectEndpoint(ep)}
                            className={`w-full pl-5 pr-3 py-1.5 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-sky-100/80 text-sky-900 font-medium'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <CircleDot className="w-3 h-3 text-violet-500 shrink-0" />
                              <span className="truncate">{ep.title}</span>
                            </span>
                            <span
                              className={`font-mono text-[10px] font-semibold shrink-0 ${METHOD_COLOR[ep.method]}`}
                            >
                              {ep.method}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer attribution */}
        <div className="px-4 py-2.5 border-t border-slate-200 bg-white text-[11px] text-slate-500 flex items-center justify-between">
          <span>OpenAPI 3.1 Docs</span>
          <span className="font-mono">{meta.version}</span>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0 bg-white">
        <div className="max-w-5xl mx-auto px-6 sm:px-12 py-8">
          {/* Top-right Export button */}
          <div className="flex justify-end mb-2 relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Export</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
            </button>

            {exportOpen && (
              <div className="absolute right-0 top-9 z-30 w-64 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-xs">
                <a
                  href="/api/v1/openapi.json?download=1"
                  onClick={() => setExportOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>OpenAPI 3.1 Spec (JSON)</span>
                </a>
                <a
                  href="/api/v1/curriculum?download=1"
                  onClick={() => setExportOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Android curriculum.json</span>
                </a>
                <a
                  href="/codeland-android-kotlin-ui.txt"
                  download="codeland-android-kotlin-ui.txt"
                  onClick={() => setExportOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 border-t border-slate-100"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Android Kotlin UI (.txt for Gemini)</span>
                </a>
                <a
                  href="/codeland-android-kotlin-ui.zip"
                  download="codeland-android-kotlin-ui.zip"
                  onClick={() => setExportOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Android Kotlin UI (.zip)</span>
                </a>
              </div>
            )}
          </div>

          {selectedView === 'overview' || !activeEndpoint ? (
            /* OVERVIEW PAGE (matches screenshot structure) */
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                  {meta.title}
                </h1>
                <span className="inline-block mt-2 px-2 py-0.5 rounded bg-slate-800 text-white font-mono text-[11px] font-semibold">
                  {meta.version}
                </span>
              </div>

              {/* API Base URL Panel */}
              <div className="rounded-md overflow-hidden border border-slate-800 bg-[#1e293b] text-slate-100">
                <div className="px-4 py-2.5 bg-[#0f172a] border-b border-slate-700/70 text-xs font-medium text-slate-300">
                  API Base URL
                </div>
                <div className="p-4 space-y-2.5 text-xs">
                  <div className="px-3 py-2 rounded bg-slate-800/70 font-mono flex items-center gap-2 overflow-x-auto">
                    <span className="text-slate-400 shrink-0">Prod:</span>
                    <span className="text-slate-100">{meta.prodBaseUrl}</span>
                  </div>
                  <div className="px-3 py-2 rounded bg-slate-800/70 font-mono flex items-center gap-2 overflow-x-auto">
                    <span className="text-slate-400 shrink-0">Dev:</span>
                    <span className="text-slate-100">{meta.localBaseUrl}</span>
                  </div>
                </div>
              </div>

              {/* Security / Bearer Auth Panel */}
              <div className="rounded-md overflow-hidden border border-slate-200 bg-slate-100">
                <div className="px-4 py-2.5 bg-slate-200/80 border-b border-slate-300/70 text-xs font-semibold text-slate-700">
                  Security
                </div>
                <div className="px-4 py-2 border-b border-slate-200 bg-slate-100 text-xs font-medium text-slate-700">
                  Bearer Auth &amp; Admin Session
                </div>
                <div className="p-4 space-y-3">
                  <div className="rounded border border-slate-300 bg-slate-50 p-3.5 space-y-2.5 text-xs text-slate-700">
                    <p>
                      Learner endpoints require a Bearer token in Authorization. Admin endpoints require CODELAND_ADMIN_API_KEY via X-Admin-Key (for backend scripts) or an HttpOnly Admin Session cookie + X-CSRF-Token.
                    </p>
                    <div>
                      <span className="text-slate-500 mr-2">Example:</span>
                      <code className="px-2 py-0.5 rounded bg-slate-200/80 font-mono text-[11px] text-slate-800">
                        Authorization: Bearer {bearerToken || 'cl_1234567890abcdef'}
                      </code>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description Section */}
              <div className="pt-2 space-y-3">
                <h2 className="text-lg font-medium text-slate-800">
                  {meta.title} ({meta.persianTitle})
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                  Production REST backend for the Kotlin Jetpack Compose Android app. Select any endpoint on the left sidebar to inspect parameters, request/response schemas, and execute live HTTP requests against the server.
                </p>
                <div className="pt-2 flex flex-wrap gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const reg = meta.endpoints.find((e) => e.id === 'auth_register');
                      if (reg) selectEndpoint(reg);
                    }}
                    className="px-3.5 py-2 rounded border border-slate-300 hover:bg-slate-50 font-medium text-slate-800 cursor-pointer"
                  >
                    Try Auth → Register / Login
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = meta.endpoints.find((e) => e.id === 'curriculum_bundle');
                      if (cur) selectEndpoint(cur);
                    }}
                    className="px-3.5 py-2 rounded border border-slate-300 hover:bg-slate-50 font-medium text-slate-800 cursor-pointer"
                  >
                    Inspect Curriculum JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const kt = meta.endpoints.find((e) => e.id === 'kotlin_kit');
                      if (kt) selectEndpoint(kt);
                    }}
                    className="px-3.5 py-2 rounded border border-slate-300 hover:bg-slate-50 font-medium text-slate-800 cursor-pointer"
                  >
                    Get Kotlin Integration Kit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const mt = meta.endpoints.find((e) => e.id === 'analytics_track');
                      if (mt) selectEndpoint(mt);
                    }}
                    className="px-3.5 py-2 rounded border border-sky-300 bg-sky-50 hover:bg-sky-100 font-medium text-sky-900 cursor-pointer"
                  >
                    Test Matomo Analytics → Track Event
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const lb = meta.endpoints.find((e) => e.id === 'leaderboard_list');
                      if (lb) selectEndpoint(lb);
                    }}
                    className="px-3.5 py-2 rounded border border-slate-300 hover:bg-slate-50 font-medium text-slate-800 cursor-pointer"
                  >
                    Test XP Leaderboard
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* ENDPOINT DETAIL + LIVE TRY-IT-OUT */
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded text-white font-mono text-xs font-semibold ${METHOD_BG[activeEndpoint.method]}`}
                  >
                    {activeEndpoint.method}
                  </span>
                  <h1 className="text-2xl font-bold text-slate-900">{activeEndpoint.title}</h1>
                  {activeEndpoint.requiresAuth && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                      <Lock className="w-3 h-3" />
                      <span>Bearer Auth</span>
                    </span>
                  )}
                </div>

                <div className="mt-3 px-3.5 py-2 rounded bg-slate-100 border border-slate-200 font-mono text-xs text-slate-800 overflow-x-auto">
                  {meta.prodBaseUrl.replace(/\/api\/v1$/, '')}
                  {activeEndpoint.path}
                </div>

                <p className="mt-3 text-sm text-slate-700">{activeEndpoint.summary}</p>
                <p className="mt-1 text-xs text-slate-500">{activeEndpoint.description}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Docs & Schema */}
                <div className="lg:col-span-6 space-y-5">
                  {activeEndpoint.params && activeEndpoint.params.length > 0 && (
                    <div className="rounded-md border border-slate-200 overflow-hidden">
                      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                        Parameters
                      </div>
                      <div className="divide-y divide-slate-200">
                        {activeEndpoint.params.map((p) => (
                          <div key={p.name} className="p-3.5 text-xs space-y-1">
                            <div className="flex items-center gap-2 font-mono">
                              <span className="font-semibold text-slate-900">{p.name}</span>
                              <span className="text-slate-400">· {p.in}</span>
                              <span className="text-slate-500">· {p.type}</span>
                              {p.required && <span className="text-rose-600">· required</span>}
                            </div>
                            <p className="text-slate-600">{p.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeEndpoint.requestBodyExample && (
                    <div className="rounded-md border border-slate-200 overflow-hidden">
                      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                        Request Body Example (application/json)
                      </div>
                      <pre className="p-3.5 bg-[#0f172a] text-slate-100 font-mono text-xs overflow-x-auto leading-5">
                        {JSON.stringify(activeEndpoint.requestBodyExample, null, 2)}
                      </pre>
                    </div>
                  )}

                  <div className="rounded-md border border-slate-200 overflow-hidden">
                    <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      Response Example (200 OK)
                    </div>
                    <pre className="p-3.5 bg-[#0f172a] text-slate-100 font-mono text-xs overflow-x-auto leading-5">
                      {JSON.stringify(activeEndpoint.responseExample, null, 2)}
                    </pre>
                  </div>
                </div>

                {/* Right Column: Interactive Try-It-Out */}
                <div className="lg:col-span-6 rounded-md border border-slate-300 bg-slate-50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">Try It Out</span>
                    <button
                      type="button"
                      onClick={handleSendRequest}
                      disabled={sending}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>{sending ? 'Sending...' : 'Send API Request'}</span>
                    </button>
                  </div>

                  <div className="p-4 space-y-4">
                    {activeEndpoint.requiresAdmin ? (
                      <div className="space-y-2 rounded border border-slate-200 bg-white p-3">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-700">
                            Admin Auth ({adminCsrfToken ? 'Cookie Session Active' : 'Not Signed In'})
                          </span>
                          {!adminSessionConfigured && (
                            <span className="text-rose-600 font-medium">
                              CODELAND_ADMIN_API_KEY not configured
                            </span>
                          )}
                          {adminCsrfToken && (
                            <button
                              type="button"
                              onClick={handleAdminLogout}
                              disabled={adminAuthLoading}
                              className="px-2 py-0.5 rounded border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Sign Out
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            value={adminKey}
                            onChange={(e) => setAdminKey(e.target.value)}
                            placeholder="Paste CODELAND_ADMIN_API_KEY"
                            className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 bg-white font-mono text-xs"
                          />
                          <button
                            type="button"
                            onClick={handleAdminLogin}
                            disabled={adminAuthLoading || !adminKey.trim()}
                            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            Start Session
                          </button>
                        </div>
                        {adminAuthMessage && (
                          <p className="text-[11px] text-slate-600">{adminAuthMessage}</p>
                        )}
                      </div>
                    ) : activeEndpoint.requiresAuth || activeEndpoint.optionalAuth ? (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Authorization: Bearer Token
                        </label>
                        <input
                          value={bearerToken}
                          onChange={(e) => setBearerToken(e.target.value)}
                          placeholder="Paste token or run Login / Register / Device Session first"
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white font-mono text-xs"
                        />
                      </div>
                    ) : null}

                    {activeEndpoint.params && activeEndpoint.params.length > 0 && (
                      <div className="space-y-2.5">
                        {activeEndpoint.params.map((p) => (
                          <div key={p.name}>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1 font-mono">
                              {p.name} ({p.in})
                            </label>
                            <input
                              value={paramValues[p.name] ?? ''}
                              onChange={(e) =>
                                setParamValues((prev) => ({ ...prev, [p.name]: e.target.value }))
                              }
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white font-mono text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {['POST', 'PUT', 'PATCH'].includes(activeEndpoint.method) && (
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Body (JSON)
                        </label>
                        <textarea
                          rows={8}
                          value={bodyText}
                          onChange={(e) => setBodyText(e.target.value)}
                          className="w-full p-2.5 rounded border border-slate-300 bg-white font-mono text-xs leading-5"
                        />
                      </div>
                    )}

                    {liveResponse && (
                      <div className="rounded border border-slate-800 bg-[#0f172a] overflow-hidden">
                        <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs font-mono">
                          <span
                            className={
                              liveResponse.status >= 200 && liveResponse.status < 300
                                ? 'text-emerald-400 font-semibold'
                                : 'text-rose-400 font-semibold'
                            }
                          >
                            HTTP {liveResponse.status} {liveResponse.statusText} · {liveResponse.durationMs}ms
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyResponse}
                            className="inline-flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer"
                          >
                            {copiedResponse ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedResponse ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <pre className="p-3 text-xs font-mono text-slate-100 max-h-96 overflow-auto leading-5">
                          {liveResponse.body}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
