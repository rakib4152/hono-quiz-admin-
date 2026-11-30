import React, { useState } from 'react';
import {
  Users,
  Smartphone,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Loader2,
  Trash2,
  Plus,
} from 'lucide-react';
import type { UserDTO, DeviceDTO } from '../../../lib/api.js';
import { DataTable, ColumnDef } from '../tables/DataTable.js';
import { Button } from '../../ui/button.js';
import { Badge } from '../../ui/badge.js';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card.js';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs.js';

interface UsersPageProps {
  users: UserDTO[];
  devices: DeviceDTO[];
  currentUser: UserDTO | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onToggleStatus: (userId: string, nextActive: boolean) => Promise<void> | void;
  onRegisterCurrentDevice: () => Promise<void> | void;
  onRevokeDevice: (deviceId: string) => Promise<void> | void;
}

export const UsersPage: React.FC<UsersPageProps> = ({
  users,
  devices,
  currentUser,
  isLoading,
  error,
  onRefresh,
  onToggleStatus,
  onRegisterCurrentDevice,
  onRevokeDevice,
}) => {
  const [activeTab, setActiveTab] = useState('users');

  const columns: ColumnDef<UserDTO>[] = [
    {
      key: 'fullName',
      header: 'Candidate / Administrator',
      sortable: true,
      render: (row) => (
        <div className="space-y-0.5">
          <div className="font-semibold text-white">{row.fullName}</div>
          <div className="text-[11px] text-slate-400 flex items-center gap-2">
            <span>{row.email}</span>
            {row.phoneNumber && <span>• {row.phoneNumber}</span>}
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      render: (row) => {
        const variant =
          row.role === 'SUPER_ADMIN' || row.role === 'ADMIN'
            ? 'default'
            : row.role === 'EXAMINER' || row.role === 'EDITOR'
              ? 'warning'
              : 'outline';
        return <Badge variant={variant as any}>{row.role}</Badge>;
      },
    },
    {
      key: 'status',
      header: 'Account Status',
      sortable: true,
      render: (row) => (
        <Badge
          variant={row.status === 'ACTIVE' ? 'success' : 'destructive'}
          className="text-[10px]"
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'quizzesTaken',
      header: 'Exams Taken',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs text-slate-300 font-semibold">
          {row.quizzesTaken} Quizzes
        </span>
      ),
    },
    {
      key: 'totalSpendBdt',
      header: 'Total Spend',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs text-emerald-400 font-bold">
          ৳ {row.totalSpendBdt.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onToggleStatus(row.id, row.status !== 'ACTIVE')}
            className="h-7 px-2 text-xs text-slate-300 hover:text-white"
          >
            {row.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="h-5 w-5 text-orange-400" />
            User Accounts & Candidate Management ({users.length} loaded)
          </h2>
          <p className="text-xs text-slate-400">
            Live directory from <code className="text-slate-300">/api/v1/users</code>,{' '}
            <code className="text-slate-300">/api/v1/auth/me</code>, and{' '}
            <code className="text-slate-300">/api/v1/devices</code>.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={onRefresh}
          disabled={isLoading}
          className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:text-white self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
          Refresh Users
        </Button>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-xl flex items-center justify-between gap-3 text-rose-200">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>
              <strong className="text-rose-300">Unable to load users:</strong> {error}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            className="h-7 text-xs border-rose-700 bg-rose-900/30 text-rose-200"
          >
            Retry
          </Button>
        </div>
      )}

      {isLoading && users.length === 0 ? (
        <div className="p-10 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center gap-2.5">
          <Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
          <div className="text-xs text-slate-400">Loading users & device sessions from live API...</div>
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-900 border border-slate-800">
            <TabsTrigger value="users" className="text-xs gap-1.5">
              <Users className="h-3.5 w-3.5 text-orange-400" /> Registered Users ({users.length})
            </TabsTrigger>
            <TabsTrigger value="devices" className="text-xs gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-sky-400" /> Active Devices ({devices.length})
            </TabsTrigger>
            <TabsTrigger value="me" className="text-xs gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> My Session (/auth/me)
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="pt-2">
            {users.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No user records returned. Sign in with an Admin account to view registered candidates.
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={users}
                totalCount={users.length}
                searchPlaceholder="Search candidates by name, email, or role..."
              />
            )}
          </TabsContent>

          <TabsContent value="devices" className="pt-2 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Devices registered to your authenticated account via <code className="text-slate-300">/api/v1/devices</code>.
              </p>
              <Button
                size="sm"
                onClick={onRegisterCurrentDevice}
                className="h-8 gap-1.5 text-xs bg-orange-600 hover:bg-orange-700 text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Register This Browser
              </Button>
            </div>

            {devices.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No active devices registered yet for this session.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {devices.map((dev) => (
                  <Card key={dev.id}>
                    <CardContent className="p-4 flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-1 min-w-0">
                        <div className="font-mono font-bold text-orange-400 truncate">
                          {dev.deviceKey}
                        </div>
                        <div className="text-slate-300">Platform: {dev.platform}</div>
                        {dev.userAgent && (
                          <div className="text-[11px] text-slate-500 truncate max-w-sm">
                            {dev.userAgent}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500">
                          Last seen: {new Date(dev.lastSeenAt).toLocaleString()}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onRevokeDevice(dev.id)}
                        className="h-7 w-7 p-0 text-slate-400 hover:text-rose-400"
                        title="Revoke Device"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="me" className="pt-2">
            <Card className="max-w-xl">
              <CardHeader>
                <CardTitle className="text-sm">Authenticated Session Profile</CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-2">
                {currentUser ? (
                  <>
                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-slate-400">User ID</span>
                      <span className="font-mono text-white">{currentUser.id}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-slate-400">Name</span>
                      <span className="text-white font-semibold">{currentUser.fullName}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-slate-400">Email</span>
                      <span className="text-slate-200">{currentUser.email}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-slate-800">
                      <span className="text-slate-400">Role</span>
                      <Badge variant="outline">{currentUser.role}</Badge>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-slate-400">Status</span>
                      <Badge variant={currentUser.status === 'ACTIVE' ? 'success' : 'destructive'}>
                        {currentUser.status}
                      </Badge>
                    </div>
                  </>
                ) : (
                  <div className="text-slate-400 py-4 text-center">
                    No active Bearer session verified by <code className="text-slate-300">/api/v1/auth/me</code>. Sign in via Clerk in the header.
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
};
