import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  History,
  Settings,
  Server,
  Database,
  RefreshCw,
  AlertCircle,
  Loader2,
  CheckCircle2,
  XCircle,
  Save,
  RotateCcw,
  FileCode,
  Smartphone,
} from 'lucide-react';
import {
  DashboardStatsDTO,
  SystemHealthDTO,
  DbHealthDTO,
  DeviceDTO,
  PRODUCTION_API_BASE_URL,
} from '../../../lib/api.js';
import { Button } from '../../ui/button.js';
import { Input } from '../../ui/input.js';
import { Badge } from '../../ui/badge.js';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card.js';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs.js';
import { toast } from 'sonner';

interface RolesAuditSettingsPageProps {
  currentPath?: string;
  stats: DashboardStatsDTO | null;
  health: SystemHealthDTO | null;
  dbHealth: DbHealthDTO | null;
  pocCheck: any;
  openApi: any;
  devices: DeviceDTO[];
  apiUrl: string;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onConfigureApiUrl: (url: string) => void;
}

const ROLE_DEFINITIONS = [
  {
    key: 'SUPER_ADMIN',
    title: 'SUPER ADMIN',
    description: 'Full unconstrained platform control, billing oversight, user role & status governance.',
  },
  {
    key: 'ADMIN',
    title: 'ADMIN',
    description: 'Full curriculum, quiz publishing, candidate attempts audit, orders & payment verification.',
  },
  {
    key: 'EDITOR',
    title: 'EDITOR / EXAMINER',
    description: 'Author, edit, and maintain questions, topics, chapters, and model tests.',
  },
  {
    key: 'USER',
    title: 'USER / CANDIDATE',
    description: 'Take timed quizzes, track personal results, bookmarks, badges, and paid quiz access.',
  },
];

export const RolesAuditSettingsPage: React.FC<RolesAuditSettingsPageProps> = ({
  currentPath = '/admin/roles',
  stats,
  health,
  dbHealth,
  pocCheck,
  openApi,
  devices,
  apiUrl,
  isLoading = false,
  error = null,
  onRefresh,
  onConfigureApiUrl,
}) => {
  const determineTab = (path: string) => {
    if (path.includes('audit-logs')) return 'diagnostics';
    if (path.includes('settings')) return 'settings';
    return 'roles';
  };

  const [activeTab, setActiveTab] = useState<string>(determineTab(currentPath));
  const [urlInput, setUrlInput] = useState<string>(apiUrl);

  useEffect(() => {
    setActiveTab(determineTab(currentPath));
  }, [currentPath]);

  useEffect(() => {
    setUrlInput(apiUrl);
  }, [apiUrl]);

  const openApiPaths = openApi?.paths ? Object.keys(openApi.paths) : [];

  const handleSaveApiUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned) {
      toast.error('Please enter a valid API base URL.');
      return;
    }
    onConfigureApiUrl(cleaned);
  };

  const handleResetProductionUrl = () => {
    setUrlInput(PRODUCTION_API_BASE_URL);
    onConfigureApiUrl(PRODUCTION_API_BASE_URL);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-orange-400" />
            Governance, RBAC Roles, Live Diagnostics & API Settings
          </h2>
          <p className="text-xs text-slate-400">
            Live role distribution from MySQL, Cloudflare Worker health telemetry, OpenAPI specification, and endpoint configuration.
          </p>
        </div>

        {onRefresh && (
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 text-slate-300 hover:text-white self-start sm:self-auto"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
            Refresh Diagnostics
          </Button>
        )}
      </div>

      {error && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-xl flex items-center justify-between gap-3 text-rose-200">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <div>
              <span className="font-semibold text-rose-300">Diagnostics Warning:</span> {error}
            </div>
          </div>
          {onRefresh && (
            <Button
              size="sm"
              variant="outline"
              onClick={onRefresh}
              className="h-7 text-xs border-rose-700 bg-rose-900/30 text-rose-200 hover:bg-rose-900/50"
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {isLoading && (
        <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-center gap-3 text-xs text-slate-400">
          <Loader2 className="h-5 w-5 text-orange-500 animate-spin" />
          Querying live Worker health, MySQL status & OpenAPI schema...
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="roles" className="text-xs gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-orange-400" /> Roles & Permissions (RBAC)
          </TabsTrigger>
          <TabsTrigger value="diagnostics" className="text-xs gap-1.5">
            <History className="h-3.5 w-3.5 text-blue-400" /> System Diagnostics & OpenAPI
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-xs gap-1.5">
            <Settings className="h-3.5 w-3.5 text-emerald-400" /> API Endpoint Settings
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Live Role Counts */}
        <TabsContent value="roles" className="space-y-4 pt-2">
          {!stats?.roleCounts && !isLoading && (
            <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/60 text-xs text-amber-200">
              Sign in with an <span className="font-mono font-bold">ADMIN</span> or{' '}
              <span className="font-mono font-bold">SUPER_ADMIN</span> Clerk account to inspect live per-role user counts from{' '}
              <code className="text-amber-300">GET /api/v1/analytics/stats</code>.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {ROLE_DEFINITIONS.map((r) => {
              const liveCount = stats?.roleCounts ? (stats.roleCounts[r.key] ?? 0) : null;
              return (
                <Card key={r.key} className="border-slate-800 bg-slate-900">
                  <CardHeader className="pb-2">
                    <Badge variant="outline" className="w-fit text-[10px] border-orange-500/30 text-orange-400 font-mono">
                      {r.key}
                    </Badge>
                    <CardTitle className="text-sm font-bold text-white mt-2">{r.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-slate-400">{r.description}</p>
                    <div className="text-xs text-emerald-400 font-mono font-semibold pt-2 border-t border-slate-800">
                      {liveCount !== null ? `${liveCount.toLocaleString()} users in MySQL` : 'Admin auth required'}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Tab 2: Live Diagnostics, OpenAPI & Devices */}
        <TabsContent value="diagnostics" className="space-y-4 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-slate-800 bg-slate-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Server className="h-4 w-4 text-orange-400" /> Worker Health (/api/v1/health)
                  </span>
                  {health?.status === 'ok' || health?.status === 'healthy' ? (
                    <Badge variant="success" className="text-[10px] gap-1">
                      <CheckCircle2 className="h-3 w-3" /> OK
                    </Badge>
                  ) : (
                    <Badge variant="destructive" className="text-[10px] gap-1">
                      <XCircle className="h-3 w-3" /> Offline
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1.5 font-mono text-slate-300">
                <div>Service: {health?.service || '—'}</div>
                <div>Version: {health?.version || '—'}</div>
                <div>Env: {health?.environment || 'production'}</div>
                <div>Timestamp: {health?.timestamp ? new Date(health.timestamp).toLocaleString() : '—'}</div>
              </CardContent>
            </Card>

            <Card className="border-slate-800 bg-slate-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Database className="h-4 w-4 text-emerald-400" /> Hostinger MySQL (/api/v1/db-health)
                  </span>
                  {dbHealth?.connected ? (
                    <Badge variant="success" className="text-[10px]">Connected</Badge>
                  ) : (
                    <Badge variant="destructive" className="text-[10px]">Disconnected</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1.5 font-mono text-slate-300">
                <div>Database: {dbHealth?.database || dbHealth?.targetDatabase || '—'}</div>
                <div>Latency: {dbHealth?.latencyMs != null ? `${dbHealth.latencyMs} ms` : '—'}</div>
                {dbHealth?.error && <div className="text-rose-400 break-words">Error: {dbHealth.error}</div>}
              </CardContent>
            </Card>

            <Card className="border-slate-800 bg-slate-900">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <FileCode className="h-4 w-4 text-sky-400" /> OpenAPI (/api/v1/openapi.json)
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {openApiPaths.length} Paths
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1.5 font-mono text-slate-300">
                <div>Spec: {openApi?.openapi || '—'}</div>
                <div>Title: {openApi?.info?.title || '—'}</div>
                <div>POC DB Check: {pocCheck?.ok || pocCheck?.status === 'ok' ? 'Passed' : pocCheck ? 'Responded' : '—'}</div>
              </CardContent>
            </Card>
          </div>

          {/* OpenAPI Endpoint Directory */}
          <Card className="border-slate-800 bg-slate-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-slate-300">
                Registered Live Endpoints from /api/v1/openapi.json ({openApiPaths.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {openApiPaths.length === 0 ? (
                <div className="text-xs text-slate-500">OpenAPI document unavailable or empty.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-[11px]">
                  {openApiPaths.map((p) => (
                    <div
                      key={p}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 truncate"
                      title={p}
                    >
                      {p}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Active Session Devices */}
          <Card className="border-slate-800 bg-slate-900">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-slate-300 flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-orange-400" />
                Registered Devices for Signed-In Account ({devices.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {devices.length === 0 ? (
                <div className="text-xs text-slate-500">No devices registered or authentication required.</div>
              ) : (
                <div className="space-y-2 text-xs">
                  {devices.map((d) => (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-mono text-white font-semibold">{d.deviceKey}</div>
                        <div className="text-[11px] text-slate-400">{d.platform} • {d.userAgent || 'Unknown client'}</div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        Last seen: {new Date(d.lastSeenAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Live API Settings */}
        <TabsContent value="settings" className="space-y-4 pt-2">
          <Card className="max-w-2xl border-slate-800 bg-slate-900">
            <CardHeader>
              <CardTitle className="text-sm text-white">Hono API Connection Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveApiUrl} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    Live Backend Base URL
                  </label>
                  <Input
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder={PRODUCTION_API_BASE_URL}
                    className="bg-slate-950 border-slate-700 font-mono text-xs"
                  />
                  <p className="text-[11px] text-slate-400">
                    Production default: <code className="text-orange-400">{PRODUCTION_API_BASE_URL}</code>. All admin tabs automatically send your Clerk Bearer token to this origin.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    className="gap-1.5 text-xs bg-orange-600 hover:bg-orange-700 text-white"
                  >
                    <Save className="h-3.5 w-3.5" /> Save & Test Connection
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleResetProductionUrl}
                    className="gap-1.5 text-xs border-slate-700 text-slate-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reset to Production URL
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
