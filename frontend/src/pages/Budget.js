import React, { useEffect, useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash, FilePdf, FileXls, ChartBar, TrendUp, Wallet, PencilSimple } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell, LineChart, Line, Area, AreaChart } from 'recharts';
import * as XLSX from 'xlsx';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const COLORS = ['#2563EB', '#16A34A', '#DC2626', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];
const TICK_STYLE = { fontSize: 11 };
const BAR_RADIUS = [2, 2, 0, 0];

const Budget = () => {
  const [heads, setHeads] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [expenditures, setExpenditures] = useState([]);
  const [summary, setSummary] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [consultancies, setConsultancies] = useState([]);
  const [grants, setGrants] = useState([]);
  const [headDialog, setHeadDialog] = useState(false);
  const [allocDialog, setAllocDialog] = useState(false);
  const [expDialog, setExpDialog] = useState(false);
  const [headForm, setHeadForm] = useState({ name: '', description: '', source: '' });
  const [allocForm, setAllocForm] = useState({ head_id: '', amount: 0, source: '', date: '', notes: '' });
  const [expForm, setExpForm] = useState({ head_id: '', amount: 0, date: '', description: '', reference_number: '', vendor: '', notes: '', consultancy_id: '', grant_id: '' });
  const [editAllocId, setEditAllocId] = useState(null);
  const [editExpId, setEditExpId] = useState(null);

  const fetchAll = useCallback(() => {
    Promise.all([
      axios.get(`${API}/budget/heads`, { withCredentials: true }),
      axios.get(`${API}/budget/allocations`, { withCredentials: true }),
      axios.get(`${API}/budget/expenditures`, { withCredentials: true }),
      axios.get(`${API}/budget/summary`, { withCredentials: true }),
      axios.get(`${API}/budget/analytics`, { withCredentials: true }).catch(() => ({ data: null })),
      axios.get(`${API}/consultancy/projects`, { withCredentials: true }).catch(() => ({ data: [] })),
      axios.get(`${API}/research/grants`, { withCredentials: true }).catch(() => ({ data: [] })),
    ]).then(([h, a, e, s, an, c, g]) => {
      setHeads(h.data); setAllocations(a.data); setExpenditures(e.data);
      setSummary(s.data); setAnalytics(an.data); setConsultancies(c.data); setGrants(g.data);
    }).catch(console.error);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const addHead = async (e) => { e.preventDefault(); await axios.post(`${API}/budget/heads`, headForm, { withCredentials: true }); toast.success('Created'); setHeadDialog(false); setHeadForm({ name: '', description: '', source: '' }); fetchAll(); };
  const deleteHead = async (id) => { await axios.delete(`${API}/budget/heads/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };
  const addAllocation = async (e) => {
    e.preventDefault();
    if (editAllocId) {
      await axios.put(`${API}/budget/allocations/${editAllocId}`, allocForm, { withCredentials: true });
      toast.success('Updated'); setEditAllocId(null);
    } else {
      await axios.post(`${API}/budget/allocations`, allocForm, { withCredentials: true });
      toast.success('Added');
    }
    setAllocDialog(false); setAllocForm({ head_id: '', amount: 0, source: '', date: '', notes: '' }); fetchAll();
  };
  const openEditAlloc = (a) => { setEditAllocId(a.id); setAllocForm({ head_id: a.head_id, amount: a.amount, source: a.source, date: a.date, notes: a.notes || '' }); setAllocDialog(true); };
  const deleteAlloc = async (id) => { await axios.delete(`${API}/budget/allocations/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };
  const addExpenditure = async (e) => {
    e.preventDefault();
    if (editExpId) {
      await axios.put(`${API}/budget/expenditures/${editExpId}`, expForm, { withCredentials: true });
      toast.success('Updated'); setEditExpId(null);
    } else {
      await axios.post(`${API}/budget/expenditures`, expForm, { withCredentials: true });
      toast.success('Recorded');
    }
    setExpDialog(false); setExpForm({ head_id: '', amount: 0, date: '', description: '', reference_number: '', vendor: '', notes: '', consultancy_id: '', grant_id: '' }); fetchAll();
  };
  const openEditExp = (e) => { setEditExpId(e.id); setExpForm({ head_id: e.head_id, amount: e.amount, date: e.date, description: e.description, reference_number: e.reference_number || '', vendor: e.vendor || '', notes: e.notes || '', consultancy_id: e.consultancy_id || '', grant_id: e.grant_id || '' }); setExpDialog(true); };
  const deleteExp = async (id) => { await axios.delete(`${API}/budget/expenditures/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };

  const downloadPDF = async (url, filename) => {
    try { const r = await axios.get(url, { withCredentials: true, responseType: 'blob' }); const a = document.createElement('a'); a.href = window.URL.createObjectURL(new Blob([r.data])); a.download = filename; a.click(); } catch { toast.error('Failed'); }
  };
  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(summary.map(s => ({ 'Budget Head': s.head_name, 'Allocated': s.allocated, 'Spent': s.spent, 'Balance': s.balance })));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Budget'); XLSX.writeFile(wb, 'budget_summary.xlsx');
  };
  const exportExpExcel = () => {
    const ws = XLSX.utils.json_to_sheet(expenditures.map(e => ({ Date: e.date, Head: getHeadName(e.head_id), Description: e.description, Vendor: e.vendor, Ref: e.reference_number, Amount: e.amount })));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Expenditures'); XLSX.writeFile(wb, 'expenditures.xlsx');
  };

  const fmt = (v) => (v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pieData = useMemo(() => summary.filter(s => s.allocated > 0), [summary]);
  const totalAllocated = useMemo(() => summary.reduce((s, h) => s + h.allocated, 0), [summary]);
  const totalSpent = useMemo(() => summary.reduce((s, h) => s + h.spent, 0), [summary]);
  const getHeadName = (id) => heads.find(h => h.id === id)?.name || id;
  const getConsName = (id) => consultancies.find(c => c.id === id)?.project_title || '';
  const getGrantName = (id) => grants.find(g => g.id === id)?.title || '';

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="budget-heading">Budget</h2>
          <p className="text-slate-500">Manage budget heads, allocations and expenditures</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={exportExcel} data-testid="export-budget-excel"><FileXls size={16} className="mr-1" />Summary</Button>
          <Button variant="outline" size="sm" onClick={() => downloadPDF(`${API}/budget/export-pdf`, 'budget_summary.pdf')} data-testid="export-budget-pdf"><FilePdf size={16} className="mr-1" />Summary PDF</Button>
          {expenditures.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={exportExpExcel} data-testid="export-exp-excel"><FileXls size={16} className="mr-1" />Expenses</Button>
              <Button variant="outline" size="sm" onClick={() => downloadPDF(`${API}/budget/expenditures/export-pdf`, 'expenditures.pdf')} data-testid="export-exp-pdf"><FilePdf size={16} className="mr-1" />Expenses PDF</Button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Card className="border-slate-200 rounded-sm" data-testid="total-allocated-card">
          <CardHeader className="pb-1"><CardTitle className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Total Allocated</CardTitle></CardHeader>
          <CardContent><div className="text-xl font-bold">{fmt(totalAllocated)}</div></CardContent>
        </Card>
        <Card className="border-slate-200 rounded-sm" data-testid="total-spent-card">
          <CardHeader className="pb-1"><CardTitle className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Total Spent</CardTitle></CardHeader>
          <CardContent><div className="text-xl font-bold">{fmt(totalSpent)}</div></CardContent>
        </Card>
        <Card className="border-slate-200 rounded-sm" data-testid="total-balance-card">
          <CardHeader className="pb-1"><CardTitle className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Balance</CardTitle></CardHeader>
          <CardContent><div className={`text-xl font-bold ${totalAllocated - totalSpent < 0 ? 'text-red-600' : 'text-green-700'}`}>{fmt(totalAllocated - totalSpent)}</div></CardContent>
        </Card>
        <Card className="border-slate-200 rounded-sm">
          <CardHeader className="pb-1"><CardTitle className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">Utilization</CardTitle></CardHeader>
          <CardContent><div className="text-xl font-bold">{analytics?.totals?.utilization || 0}%</div></CardContent>
        </Card>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-4" data-testid="budget-tabs">
        <TabsList>
          <TabsTrigger value="dashboard" data-testid="tab-budget-dashboard"><ChartBar size={14} className="mr-1" />Dashboard</TabsTrigger>
          <TabsTrigger value="heads" data-testid="tab-heads">Heads</TabsTrigger>
          <TabsTrigger value="allocations" data-testid="tab-allocations">Allocations</TabsTrigger>
          <TabsTrigger value="expenditures" data-testid="tab-expenditures">Expenditures</TabsTrigger>
        </TabsList>

        {/* ═══ DASHBOARD TAB ═══ */}
        <TabsContent value="dashboard">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Budget vs Expenditure */}
            {summary.length > 0 && (
              <Card className="border-slate-200 rounded-sm">
                <CardHeader><CardTitle className="text-sm">Budget vs Expenditure by Head</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={summary}><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="head_name" tick={TICK_STYLE} angle={-20} textAnchor="end" height={50} /><YAxis tick={TICK_STYLE} />
                      <Tooltip formatter={(v) => fmt(v)} /><Legend />
                      <Bar dataKey="allocated" fill="#2563EB" name="Allocated" radius={BAR_RADIUS} />
                      <Bar dataKey="spent" fill="#DC2626" name="Spent" radius={BAR_RADIUS} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
            {/* Allocation Distribution Pie */}
            {pieData.length > 0 && (
              <Card className="border-slate-200 rounded-sm">
                <CardHeader><CardTitle className="text-sm">Allocation Distribution</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={pieData} dataKey="allocated" nameKey="head_name" cx="50%" cy="50%" outerRadius={100} innerRadius={50}
                        label={({ head_name, percent }) => `${head_name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        {summary.map((entry) => <Cell key={entry.head_id} fill={COLORS[summary.indexOf(entry) % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => fmt(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
            {/* Monthly Spending Trend */}
            {analytics?.monthly_trend?.length > 0 && (
              <Card className="border-slate-200 rounded-sm">
                <CardHeader><CardTitle className="text-sm">Monthly Spending Trend</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={analytics.monthly_trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" /><XAxis dataKey="month" tick={TICK_STYLE} /><YAxis tick={TICK_STYLE} />
                      <Tooltip formatter={(v) => fmt(v)} /><Area type="monotone" dataKey="amount" stroke="#2563EB" fill="#2563EB" fillOpacity={0.1} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
            {/* Source Breakdown */}
            {analytics?.source_breakdown?.length > 0 && (
              <Card className="border-slate-200 rounded-sm">
                <CardHeader><CardTitle className="text-sm">Funding Sources</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analytics.source_breakdown.map((s, i) => (
                      <div key={s.source}>
                        <div className="flex justify-between text-sm mb-1"><span>{s.source}</span><span className="font-medium">{fmt(s.amount)}</span></div>
                        <div className="w-full bg-slate-100 rounded-full h-2"><div className="h-2 rounded-full" style={{ width: `${Math.min(100, (s.amount / totalAllocated) * 100)}%`, backgroundColor: COLORS[i % COLORS.length] }} /></div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
            {/* Per-Head Utilization */}
            {analytics?.head_details?.length > 0 && (
              <Card className="border-slate-200 rounded-sm lg:col-span-2">
                <CardHeader><CardTitle className="text-sm">Head-wise Utilization</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {analytics.head_details.map(h => (
                      <div key={h.head_id} className="p-3 border border-slate-200 rounded-sm">
                        <p className="font-medium text-sm">{h.head_name}</p>
                        <div className="flex justify-between text-xs text-slate-500 mt-1"><span>Allocated: {fmt(h.allocated)}</span><span>Spent: {fmt(h.spent)}</span></div>
                        <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
                          <div className={`h-2 rounded-full ${h.utilization > 90 ? 'bg-red-500' : h.utilization > 70 ? 'bg-amber-500' : 'bg-green-500'}`} style={{ width: `${Math.min(100, h.utilization)}%` }} />
                        </div>
                        <p className="text-xs text-right mt-1 font-medium">{h.utilization}% used</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* ═══ HEADS TAB ═══ */}
        <TabsContent value="heads">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Budget Heads</CardTitle>
              <Dialog open={headDialog} onOpenChange={setHeadDialog}><DialogTrigger asChild><Button size="sm" data-testid="add-head"><Plus size={16} className="mr-1" />Add Head</Button></DialogTrigger>
                <DialogContent><DialogHeader><DialogTitle>Create Budget Head</DialogTitle></DialogHeader>
                  <form onSubmit={addHead} className="space-y-3">
                    <div className="space-y-2"><Label>Name</Label><Input data-testid="head-name" value={headForm.name} onChange={e => setHeadForm({...headForm, name: e.target.value})} required placeholder="Equipment, Travel, Consumables" /></div>
                    <div className="space-y-2"><Label>Description</Label><Textarea value={headForm.description} onChange={e => setHeadForm({...headForm, description: e.target.value})} rows={2} /></div>
                    <div className="space-y-2"><Label>Source</Label><Input value={headForm.source} onChange={e => setHeadForm({...headForm, source: e.target.value})} placeholder="Grant, Institute fund" /></div>
                    <Button type="submit" className="w-full" data-testid="submit-head">Create</Button>
                  </form></DialogContent></Dialog>
            </CardHeader>
            <CardContent>
              {summary.length === 0 ? <p className="text-center py-8 text-slate-500">No budget heads yet.</p> : (
                <Table><TableHeader><TableRow><TableHead>Head</TableHead><TableHead className="text-right">Allocated</TableHead><TableHead className="text-right">Spent</TableHead><TableHead className="text-right">Balance</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {summary.map(s => (
                      <TableRow key={s.head_id} data-testid={`head-row-${s.head_id}`}>
                        <TableCell className="font-medium">{s.head_name}</TableCell>
                        <TableCell className="text-right">{fmt(s.allocated)}</TableCell><TableCell className="text-right">{fmt(s.spent)}</TableCell>
                        <TableCell className={`text-right font-medium ${s.balance < 0 ? 'text-red-600' : 'text-green-700'}`}>{fmt(s.balance)}</TableCell>
                        <TableCell className="text-right"><Button variant="ghost" size="sm" className="text-red-600" onClick={() => deleteHead(s.head_id)}><Trash size={14} /></Button></TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-bold bg-slate-50"><TableCell>TOTAL</TableCell><TableCell className="text-right">{fmt(totalAllocated)}</TableCell><TableCell className="text-right">{fmt(totalSpent)}</TableCell><TableCell className={`text-right ${totalAllocated-totalSpent<0?'text-red-600':'text-green-700'}`}>{fmt(totalAllocated-totalSpent)}</TableCell><TableCell /></TableRow>
                  </TableBody></Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══ ALLOCATIONS TAB ═══ */}
        <TabsContent value="allocations">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Fund Allocations</CardTitle>
              <Dialog open={allocDialog} onOpenChange={v => { setAllocDialog(v); if (!v) { setEditAllocId(null); setAllocForm({ head_id: '', amount: 0, source: '', date: '', notes: '' }); } }}><DialogTrigger asChild><Button size="sm" data-testid="add-allocation"><Plus size={16} className="mr-1" />Add Funds</Button></DialogTrigger>
                <DialogContent><DialogHeader><DialogTitle>{editAllocId ? 'Edit' : 'Add'} Fund Allocation</DialogTitle></DialogHeader>
                  <form onSubmit={addAllocation} className="space-y-3">
                    <div className="space-y-2"><Label>Budget Head</Label><Select value={allocForm.head_id} onValueChange={v => setAllocForm({...allocForm, head_id: v})}><SelectTrigger data-testid="alloc-head"><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{heads.map(h => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent></Select></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Amount</Label><Input type="number" data-testid="alloc-amount" value={allocForm.amount} onChange={e => setAllocForm({...allocForm, amount: parseFloat(e.target.value)})} required /></div>
                      <div className="space-y-2"><Label>Date</Label><Input type="date" value={allocForm.date} onChange={e => setAllocForm({...allocForm, date: e.target.value})} required /></div>
                    </div>
                    <div className="space-y-2"><Label>Source</Label><Input value={allocForm.source} onChange={e => setAllocForm({...allocForm, source: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>Notes</Label><Textarea value={allocForm.notes} onChange={e => setAllocForm({...allocForm, notes: e.target.value})} rows={2} /></div>
                    <Button type="submit" className="w-full" data-testid="submit-allocation">{editAllocId ? 'Update' : 'Add Funds'}</Button>
                  </form></DialogContent></Dialog>
            </CardHeader>
            <CardContent>
              {allocations.length === 0 ? <p className="text-center py-8 text-slate-500">No allocations yet</p> : (
                <Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Head</TableHead><TableHead>Source</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>{allocations.map(a => (
                    <TableRow key={a.id}><TableCell>{a.date}</TableCell><TableCell className="font-medium">{getHeadName(a.head_id)}</TableCell><TableCell>{a.source}</TableCell>
                      <TableCell className="text-right font-medium text-green-700">{fmt(a.amount)}</TableCell>
                      <TableCell className="text-right space-x-1"><Button variant="ghost" size="sm" onClick={() => openEditAlloc(a)} data-testid={`edit-alloc-${a.id}`}><PencilSimple size={14} /></Button><Button variant="ghost" size="sm" className="text-red-600" onClick={() => deleteAlloc(a.id)}><Trash size={14} /></Button></TableCell>
                    </TableRow>
                  ))}</TableBody></Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══ EXPENDITURES TAB ═══ */}
        <TabsContent value="expenditures">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
              <CardTitle>Expenditures</CardTitle>
              <Dialog open={expDialog} onOpenChange={v => { setExpDialog(v); if (!v) { setEditExpId(null); setExpForm({ head_id: '', amount: 0, date: '', description: '', reference_number: '', vendor: '', notes: '', consultancy_id: '', grant_id: '' }); } }}><DialogTrigger asChild><Button size="sm" data-testid="add-expenditure"><Plus size={16} className="mr-1" />Record</Button></DialogTrigger>
                <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>{editExpId ? 'Edit' : 'Record'} Expenditure</DialogTitle><DialogDescription>Record spending against a budget head</DialogDescription></DialogHeader>
                  <form onSubmit={addExpenditure} className="space-y-3">
                    <div className="space-y-2"><Label>Budget Head</Label><Select value={expForm.head_id} onValueChange={v => setExpForm({...expForm, head_id: v})}><SelectTrigger data-testid="exp-head"><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{heads.map(h => <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>)}</SelectContent></Select></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Amount</Label><Input type="number" data-testid="exp-amount" value={expForm.amount} onChange={e => setExpForm({...expForm, amount: parseFloat(e.target.value)})} required /></div>
                      <div className="space-y-2"><Label>Date</Label><Input type="date" value={expForm.date} onChange={e => setExpForm({...expForm, date: e.target.value})} required /></div>
                    </div>
                    <div className="space-y-2"><Label>Description</Label><Input data-testid="exp-desc" value={expForm.description} onChange={e => setExpForm({...expForm, description: e.target.value})} required /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Reference No.</Label><Input value={expForm.reference_number} onChange={e => setExpForm({...expForm, reference_number: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Vendor</Label><Input value={expForm.vendor} onChange={e => setExpForm({...expForm, vendor: e.target.value})} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Grant (optional)</Label><Select value={expForm.grant_id} onValueChange={v => setExpForm({...expForm, grant_id: v})}><SelectTrigger><SelectValue placeholder="None" /></SelectTrigger><SelectContent><SelectItem value="none">None</SelectItem>{grants.map(g => <SelectItem key={g.id} value={g.id}>{g.title}</SelectItem>)}</SelectContent></Select></div>
                      <div className="space-y-2"><Label>Consultancy (optional)</Label><Select value={expForm.consultancy_id} onValueChange={v => setExpForm({...expForm, consultancy_id: v})}><SelectTrigger><SelectValue placeholder="None" /></SelectTrigger><SelectContent><SelectItem value="none">None</SelectItem>{consultancies.map(c => <SelectItem key={c.id} value={c.id}>{c.project_title}</SelectItem>)}</SelectContent></Select></div>
                    </div>
                    <div className="space-y-2"><Label>Notes</Label><Textarea value={expForm.notes} onChange={e => setExpForm({...expForm, notes: e.target.value})} rows={2} /></div>
                    <Button type="submit" className="w-full" data-testid="submit-expenditure">{editExpId ? 'Update' : 'Record'}</Button>
                  </form></DialogContent></Dialog>
            </CardHeader>
            <CardContent>
              {expenditures.length === 0 ? <p className="text-center py-8 text-slate-500">No expenditures yet</p> : (
                <div className="overflow-x-auto">
                  <Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Head</TableHead><TableHead>Description</TableHead><TableHead>Vendor</TableHead><TableHead>Grant/Cons.</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                    <TableBody>{expenditures.map(e => (
                      <TableRow key={e.id}><TableCell className="whitespace-nowrap">{e.date}</TableCell><TableCell className="font-medium">{getHeadName(e.head_id)}</TableCell><TableCell className="max-w-xs truncate">{e.description}</TableCell>
                        <TableCell>{e.vendor || '-'}</TableCell><TableCell className="text-xs">{e.grant_id ? getGrantName(e.grant_id) : e.consultancy_id ? getConsName(e.consultancy_id) : '-'}</TableCell>
                        <TableCell className="text-right font-medium text-red-600">{fmt(e.amount)}</TableCell>
                        <TableCell className="text-right space-x-1"><Button variant="ghost" size="sm" onClick={() => openEditExp(e)} data-testid={`edit-exp-${e.id}`}><PencilSimple size={14} /></Button><Button variant="ghost" size="sm" className="text-red-600" onClick={() => deleteExp(e.id)}><Trash size={14} /></Button></TableCell>
                      </TableRow>
                    ))}</TableBody></Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Budget;
