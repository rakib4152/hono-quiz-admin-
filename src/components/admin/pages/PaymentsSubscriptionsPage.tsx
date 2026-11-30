import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Receipt,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Plus,
  RefreshCw,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import type {
  OrderPaymentDTO,
  PaymentRecordDTO,
  QuizAccessDTO,
  QuizDTO,
} from '../../../lib/api.js';
import { Button } from '../../ui/button.js';
import { Badge } from '../../ui/badge.js';
import { Input } from '../../ui/input.js';
import { Label } from '../../ui/label.js';
import { Card, CardContent } from '../../ui/card.js';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs.js';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../ui/dialog.js';

interface PaymentsSubscriptionsPageProps {
  currentPath?: string;
  orders: OrderPaymentDTO[];
  payments: PaymentRecordDTO[];
  quizAccessList: QuizAccessDTO[];
  quizzes: QuizDTO[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onCreateOrder: (payload: { quizId: string; amount?: number; provider: string }) => Promise<void> | void;
  onVerifyPayment: (orderId: string, provider?: string) => Promise<void> | void;
}

export const PaymentsSubscriptionsPage: React.FC<PaymentsSubscriptionsPageProps> = ({
  currentPath = '/admin/orders',
  orders,
  payments,
  quizAccessList,
  quizzes,
  isLoading,
  error,
  onRefresh,
  onCreateOrder,
  onVerifyPayment,
}) => {
  const resolveTab = (path: string) => {
    if (path.includes('payments')) return 'payments';
    if (path.includes('subscriptions')) return 'plans';
    if (path.includes('coupons')) return 'coupons';
    return 'orders';
  };

  const [activeTab, setActiveTab] = useState(resolveTab(currentPath));
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [amountInput, setAmountInput] = useState<number>(150);
  const [providerInput, setProviderInput] = useState('SSLCOMMERZ');

  useEffect(() => {
    setActiveTab(resolveTab(currentPath));
  }, [currentPath]);

  const handleOpenCreateOrder = () => {
    setSelectedQuizId(quizzes[0]?.id || '');
    setAmountInput(quizzes[0]?.priceBdt || 150);
    setProviderInput('SSLCOMMERZ');
    setCreateOpen(true);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuizId) return;
    await onCreateOrder({
      quizId: selectedQuizId,
      amount: Number(amountInput) || undefined,
      provider: providerInput,
    });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-orange-400" />
            Finance, Orders, Payments & Quiz Access
          </h2>
          <p className="text-xs text-slate-400">
            Live billing records from <code className="text-slate-300">/api/v1/orders</code>,{' '}
            <code className="text-slate-300">/api/v1/payments</code>, and{' '}
            <code className="text-slate-300">/api/v1/quiz-access</code>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={handleOpenCreateOrder}
            className="h-8 gap-1.5 text-xs bg-orange-600 hover:bg-orange-700 text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Create Order
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-xl flex items-center justify-between gap-3 text-rose-200">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>
              <strong className="text-rose-300">Unable to load finance data:</strong> {error}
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

      {isLoading && orders.length === 0 && payments.length === 0 ? (
        <div className="p-10 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center gap-2.5">
          <Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
          <div className="text-xs text-slate-400">Loading orders, payments & entitlements from live API...</div>
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-900 border-slate-800 flex-wrap h-auto">
            <TabsTrigger value="orders" className="text-xs gap-1.5">
              <Receipt className="h-3.5 w-3.5" /> Orders ({orders.length})
            </TabsTrigger>
            <TabsTrigger value="payments" className="text-xs gap-1.5">
              <CreditCard className="h-3.5 w-3.5" /> Payments ({payments.length})
            </TabsTrigger>
            <TabsTrigger value="access" className="text-xs gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Quiz Access ({quizAccessList.length})
            </TabsTrigger>
            <TabsTrigger value="plans" className="text-xs gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" /> Subscriptions
            </TabsTrigger>
            <TabsTrigger value="coupons" className="text-xs gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Coupons
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Orders */}
          <TabsContent value="orders" className="space-y-4 pt-2">
            {orders.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No orders found in Hostinger MySQL yet.
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-950 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Candidate</th>
                      <th className="p-3">Quiz</th>
                      <th className="p-3">Gateway</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-mono font-bold text-orange-400">{ord.orderNumber}</td>
                        <td className="p-3">{ord.userEmail}</td>
                        <td className="p-3 text-slate-300">{ord.quizTitle || ord.quizId || '—'}</td>
                        <td className="p-3">
                          <Badge variant="outline" className="text-[10px] font-mono">
                            {ord.gateway}
                          </Badge>
                        </td>
                        <td className="p-3 font-mono font-bold text-emerald-400">
                          ৳ {ord.amountBdt.toLocaleString()}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={ord.status === 'PAID' ? 'success' : ord.status === 'FAILED' ? 'destructive' : 'warning'}
                            className="text-[10px]"
                          >
                            {ord.status}
                          </Badge>
                        </td>
                        <td className="p-3">
                          {ord.status !== 'PAID' ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => onVerifyPayment(ord.id, ord.gateway)}
                              className="h-7 text-[11px] gap-1 border-emerald-700 text-emerald-400 hover:bg-emerald-950/40"
                            >
                              <CheckCircle2 className="h-3 w-3" /> Verify & Unlock
                            </Button>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">
                              {ord.transactionId}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* Tab 2: Payments */}
          <TabsContent value="payments" className="space-y-4 pt-2">
            {payments.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No payment transactions recorded yet.
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-950 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="p-3">Payment ID</th>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Provider</th>
                      <th className="p-3">Reference</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {payments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-mono text-orange-400">{pay.id}</td>
                        <td className="p-3 font-mono text-slate-300">{pay.orderId}</td>
                        <td className="p-3">
                          <Badge variant="outline" className="text-[10px] font-mono">
                            {pay.provider}
                          </Badge>
                        </td>
                        <td className="p-3 font-mono text-slate-400 text-[11px]">
                          {pay.providerReference || '—'}
                        </td>
                        <td className="p-3 font-mono font-bold text-emerald-400">
                          {pay.currency} {Number(pay.amount || 0).toLocaleString()}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={pay.status === 'SUCCESS' ? 'success' : pay.status === 'FAILED' ? 'destructive' : 'warning'}
                            className="text-[10px]"
                          >
                            {pay.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* Tab 3: Quiz Access Entitlements */}
          <TabsContent value="access" className="space-y-4 pt-2">
            {quizAccessList.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No paid quiz access grants found yet.
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-950 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="p-3">Grant ID</th>
                      <th className="p-3">Candidate</th>
                      <th className="p-3">Quiz</th>
                      <th className="p-3">Order</th>
                      <th className="p-3">Granted At</th>
                      <th className="p-3">Expires At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-200">
                    {quizAccessList.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-mono text-orange-400">{g.id}</td>
                        <td className="p-3">{g.userEmail || g.userId}</td>
                        <td className="p-3 text-white">{g.quizTitle || g.quizId}</td>
                        <td className="p-3 font-mono text-slate-400">{g.orderId || '—'}</td>
                        <td className="p-3 text-slate-400">
                          {new Date(g.grantedAt).toLocaleDateString()}
                        </td>
                        <td className="p-3 text-slate-300">
                          {g.expiresAt ? new Date(g.expiresAt).toLocaleDateString() : 'Lifetime'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          {/* Tab 4: Subscriptions */}
          <TabsContent value="plans" className="pt-2">
            <Card>
              <CardContent className="p-8 text-center space-y-2 text-xs text-slate-400">
                <RotateCcw className="h-6 w-6 text-slate-500 mx-auto" />
                <div className="font-semibold text-white">No Subscription Plans Configured</div>
                <p className="max-w-md mx-auto">
                  Paid access currently operates per-quiz via <code className="text-slate-300">/api/v1/orders</code>,{' '}
                  <code className="text-slate-300">/api/v1/payments/verify</code>, and{' '}
                  <code className="text-slate-300">/api/v1/quiz-access</code>.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 5: Coupons */}
          <TabsContent value="coupons" className="pt-2">
            <Card>
              <CardContent className="p-8 text-center space-y-2 text-xs text-slate-400">
                <Sparkles className="h-6 w-6 text-slate-500 mx-auto" />
                <div className="font-semibold text-white">No Discount Coupons Configured</div>
                <p className="max-w-md mx-auto">
                  The backend schema currently bills directly against each quiz&apos;s authoritative price in MySQL without active coupon codes.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Create Order Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <form onSubmit={handleSubmitOrder}>
          <DialogHeader>
            <DialogTitle className="text-white text-sm">Create Paid Quiz Order</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Calls <code className="text-slate-300">POST /api/v1/orders</code> on the live API.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-3 text-xs">
            <div className="space-y-1">
              <Label className="text-xs text-slate-300">Quiz *</Label>
              <select
                value={selectedQuizId}
                onChange={(e) => {
                  setSelectedQuizId(e.target.value);
                  const found = quizzes.find((q) => q.id === e.target.value);
                  if (found && found.priceBdt > 0) setAmountInput(found.priceBdt);
                }}
                required
                className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg p-2"
              >
                <option value="">Select a quiz...</option>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.titleEn} (৳ {q.priceBdt})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Amount (BDT)</Label>
                <Input
                  type="number"
                  min={0}
                  value={amountInput}
                  onChange={(e) => setAmountInput(Number(e.target.value))}
                  className="bg-slate-950 border-slate-700 text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-slate-300">Gateway Provider</Label>
                <select
                  value={providerInput}
                  onChange={(e) => setProviderInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg p-2"
                >
                  <option value="SSLCOMMERZ">SSLCOMMERZ</option>
                  <option value="AAMARPAY">AAMARPAY</option>
                  <option value="BKASH">BKASH</option>
                  <option value="NAGAD">NAGAD</option>
                </select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" size="sm" variant="outline" onClick={() => setCreateOpen(false)} className="text-xs">
              Cancel
            </Button>
            <Button type="submit" size="sm" className="text-xs bg-orange-600 hover:bg-orange-700 text-white">
              Create Order
            </Button>
          </DialogFooter>
        </form>
      </Dialog>
    </div>
  );
};
