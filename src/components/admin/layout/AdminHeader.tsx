import React, { useState } from 'react';
import {
  Sun,
  Moon,
  ChevronRight,
  Menu,
  CheckCircle,
  AlertTriangle,
  Server,
  RefreshCw,
  Settings,
  Database,
  Activity,
} from 'lucide-react';
import { Button } from '../../ui/button.js';
import { Badge } from '../../ui/badge.js';
import {
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from '@clerk/clerk-react';
import { useClerkEnabled } from '../../auth/ClerkAuthProvider.js';
import { Input } from '../../ui/input.js';
import { Label } from '../../ui/label.js';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../ui/dialog.js';
import {
  PRODUCTION_API_BASE_URL,
  type SystemHealthDTO,
  type DbHealthDTO,
} from '../../../lib/api.js';

interface AdminHeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onToggleMobileMenu?: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  isLiveConnected?: boolean;
  isRefreshing?: boolean;
  apiUrl?: string;
  systemHealth?: SystemHealthDTO | null;
  dbHealth?: DbHealthDTO | null;
  onRefreshData?: () => void;
  onConfigureApiUrl?: (newUrl: string) => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  currentPath,
  onNavigate,
  onToggleMobileMenu,
  isDarkMode,
  onToggleDarkMode,
  isLiveConnected = false,
  isRefreshing = false,
  apiUrl = PRODUCTION_API_BASE_URL,
  systemHealth = null,
  dbHealth = null,
  onRefreshData,
  onConfigureApiUrl,
}) => {
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [tempApiUrl, setTempApiUrl] = useState(apiUrl);
  const isClerkEnabled = useClerkEnabled();

  const pathParts = currentPath.split('/').filter(Boolean);
  const isDbConnected = Boolean(dbHealth?.connected);

  return (
    <header className="h-14 bg-slate-900 border-b border-slate-800 px-4 flex items-center justify-between sticky top-0 z-20">
      {/* Left: Mobile trigger & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        {onToggleMobileMenu && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleMobileMenu}
            className="md:hidden h-8 w-8"
          >
            <Menu className="h-4 w-4" />
          </Button>
        )}

        <nav className="flex items-center gap-1.5 text-xs text-slate-400 truncate">
          <span
            onClick={() => onNavigate('/admin/dashboard')}
            className="hover:text-slate-200 cursor-pointer font-medium"
          >
            JobExamBD
          </span>
          {pathParts.map((part, index) => {
            const isLast = index === pathParts.length - 1;
            const fullSubPath = '/' + pathParts.slice(0, index + 1).join('/');
            const formatted = part.charAt(0).toUpperCase() + part.slice(1);
            return (
              <React.Fragment key={`${part}-${index}`}>
                <ChevronRight className="h-3 w-3 text-slate-600 shrink-0" />
                <span
                  onClick={() => !isLast && onNavigate(fullSubPath)}
                  className={
                    isLast
                      ? 'text-orange-400 font-semibold capitalize truncate'
                      : 'hover:text-slate-200 cursor-pointer capitalize'
                  }
                >
                  {formatted}
                </span>
              </React.Fragment>
            );
          })}
        </nav>
      </div>

      {/* Right: Live Diagnostics Badges, API Config, Theme & Clerk Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Live System & DB Health Popover */}
        <div className="relative">
          <button
            onClick={() => setShowDiagnostics(!showDiagnostics)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-slate-800 bg-slate-950 hover:bg-slate-800 transition text-slate-300"
            title="Live System & MySQL Health Diagnostics"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isLiveConnected && isDbConnected
                  ? 'bg-emerald-400 animate-pulse'
                  : isLiveConnected
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
              }`}
            />
            <span className="hidden sm:inline">
              {isLiveConnected
                ? isDbConnected
                  ? `API & DB Live${dbHealth?.latencyMs ? ` (${dbHealth.latencyMs}ms)` : ''}`
                  : 'API Live (DB Check Pending)'
                : 'API Offline'}
            </span>
            <Activity className="h-3 w-3 text-slate-500" />
          </button>

          {showDiagnostics && (
            <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-3 z-50 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-xs font-bold text-white">System & Diagnostics</span>
                <button
                  onClick={() => {
                    setShowDiagnostics(false);
                    onNavigate('/admin/audit-logs');
                  }}
                  className="text-[10px] text-orange-400 hover:underline"
                >
                  Full diagnostics →
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-start gap-2.5">
                {isLiveConnected ? (
                  <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="text-xs space-y-0.5">
                  <div className="font-semibold text-slate-200">
                    Hono Worker Gateway: {systemHealth?.status || (isLiveConnected ? 'healthy' : 'unreachable')}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono truncate max-w-[230px]">
                    {apiUrl}
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 flex items-start gap-2.5">
                <Database
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    isDbConnected ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                />
                <div className="text-xs space-y-0.5">
                  <div className="font-semibold text-slate-200">
                    Hostinger MySQL:{' '}
                    {dbHealth ? (dbHealth.connected ? 'Connected' : 'Error') : 'Not Checked'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {dbHealth?.connected
                      ? `${dbHealth.targetDatabase || dbHealth.database || 'u427015050_drizzle'} • ${dbHealth.latencyMs ?? 0}ms ping`
                      : dbHealth?.error || 'Click refresh to run /api/v1/db-health'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Configure Base URL button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            setTempApiUrl(apiUrl);
            setShowApiConfig(true);
          }}
          className="h-8 w-8 text-slate-400 hover:text-white"
          title="Configure Hono API Base URL"
        >
          <Settings className="h-3.5 w-3.5" />
        </Button>

        {onRefreshData && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onRefreshData}
            disabled={isRefreshing}
            className="h-8 w-8 text-slate-400 hover:text-white"
            title="Refresh live data for active section"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-orange-400' : ''}`} />
          </Button>
        )}

        {/* Dark/Light mode toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleDarkMode}
          className="h-8 w-8 text-slate-400 hover:text-slate-200"
          title="Toggle theme"
        >
          {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* Clerk Authentication Controls */}
        <div className="flex items-center gap-2 pl-1 border-l border-slate-800 ml-1">
          {isClerkEnabled ? (
            <ClerkHeaderControls />
          ) : (
            <Badge variant="secondary" className="text-[11px] font-medium">
              Auth Ready
            </Badge>
          )}
        </div>
      </div>

      {/* Hono API Endpoint Configuration Dialog */}
      <Dialog open={showApiConfig} onOpenChange={setShowApiConfig}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Server className="h-4 w-4 text-orange-400" />
            Live Hono API Endpoint Settings
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Configure the Cloudflare Workers Hono API base URL connected to Hostinger MySQL via Drizzle ORM.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-300">API Base URL</Label>
            <Input
              value={tempApiUrl}
              onChange={(e) => setTempApiUrl(e.target.value)}
              placeholder={PRODUCTION_API_BASE_URL}
              className="font-mono text-xs bg-slate-950 border-slate-700"
            />
            <p className="text-[11px] text-slate-500">
              Production default: <code className="text-slate-300">{PRODUCTION_API_BASE_URL}</code>
            </p>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-xs">
            <div className="font-semibold text-slate-300 flex items-center justify-between">
              <span>Live Gateway Status:</span>
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isLiveConnected ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isLiveConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                  }`}
                />
                {isLiveConnected ? 'Connected (Live API)' : 'Disconnected / Error'}
              </span>
            </div>
            <p className="text-slate-500 text-[11px]">
              All dashboard metrics, catalog records, attempts, and payments are fetched directly from this live API with zero mock fallbacks.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setTempApiUrl(PRODUCTION_API_BASE_URL);
              if (onConfigureApiUrl) onConfigureApiUrl(PRODUCTION_API_BASE_URL);
              setShowApiConfig(false);
            }}
            className="text-xs border-slate-700"
          >
            Reset to Default
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (onConfigureApiUrl) {
                onConfigureApiUrl(tempApiUrl);
              }
              setShowApiConfig(false);
            }}
            className="text-xs bg-orange-600 hover:bg-orange-700 text-white"
          >
            Save & Reconnect
          </Button>
        </DialogFooter>
      </Dialog>
    </header>
  );
};

const ClerkHeaderControls: React.FC = () => {
  const { user } = useUser();

  return (
    <>
      <ClerkLoading>
        <div className="h-8 w-20 rounded-md bg-slate-800/60 animate-pulse" />
      </ClerkLoading>
      <ClerkFailed>
        <Badge variant="secondary" className="text-[11px] font-medium">
          Clerk Admin
        </Badge>
      </ClerkFailed>
      <ClerkLoaded>
        <SignedIn>
          <div className="flex items-center gap-2.5">
            <div className="hidden lg:flex flex-col text-right leading-none">
              <span className="text-xs font-semibold text-white">
                {user?.fullName || user?.firstName || 'Admin User'}
              </span>
              <span className="text-[10px] text-slate-400 max-w-[140px] truncate">
                {user?.primaryEmailAddress?.emailAddress || 'Authenticated'}
              </span>
            </div>
            <UserButton
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  userButtonAvatarBox: 'h-8 w-8 ring-2 ring-orange-500/50 rounded-full',
                  userButtonPopoverCard: 'bg-slate-900 border border-slate-800 text-white shadow-2xl',
                },
              }}
            />
          </div>
        </SignedIn>

        <SignedOut>
          <div className="flex items-center gap-2">
            <SignInButton mode="modal">
              <Button
                size="sm"
                className="h-8 px-3 text-xs bg-orange-600 hover:bg-orange-700 text-white font-medium shadow-sm transition"
              >
                Sign In
              </Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition"
              >
                Sign Up
              </Button>
            </SignUpButton>
          </div>
        </SignedOut>
      </ClerkLoaded>
    </>
  );
};
