import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, FilePdf, Trash, Plus } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DEFAULT_COSTING = {
  cf_pi: 0, cf_copi1: 0, cf_copi2: 0, cf_outside_expert: 0,
  pss: 0, pss_details: '', oe: 0, ce: 0,
  overhead_percent: 20, cnl: 0, gst_percent: 18
};

const ConsultancyDetail = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [payments, setPayments] = useState([]);
  const [costing, setCosting] = useState(DEFAULT_COSTING);
  const [paymentDialog, setPaymentDialog] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ consultancy_id: '', amount: 0, date: '', invoice_number: '', status: 'Pending', notes: '' });

  const fetchData = useCallback(() => {
    Promise.all([
      axios.get(`${API}/consultancy/projects/${projectId}`, { withCredentials: true }),
      axios.get(`${API}/consultancy/payments?consultancy_id=${projectId}`, { withCredentials: true }),
    ]).then(([p, pay]) => {
      setProject(p.data);
      setCosting(p.data.costing || DEFAULT_COSTING);
      setPayments(pay.data);
    }).catch(console.error);
  }, [projectId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const saveCosting = async () => {
    try {
      await axios.put(`${API}/consultancy/projects/${projectId}/costing`, costing, { withCredentials: true });
      toast.success('Costing saved');
      fetchData();
    } catch { toast.error('Failed'); }
  };

  const addPayment = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/consultancy/payments`, { ...paymentForm, consultancy_id: projectId }, { withCredentials: true });
      toast.success('Payment recorded');
      setPaymentDialog(false);
      setPaymentForm({ consultancy_id: '', amount: 0, date: '', invoice_number: '', status: 'Pending', notes: '' });
      fetchData();
    } catch { toast.error('Failed'); }
  };

  const deletePayment = async (id) => {
    await axios.delete(`${API}/consultancy/payments/${id}`, { withCredentials: true });
    toast.success('Deleted');
    fetchData();
  };

  const downloadPDF = async () => {
    try {
      const r = await axios.get(`${API}/consultancy/projects/${projectId}/export-pdf`, { withCredentials: true, responseType: 'blob' });
      const a = document.createElement('a'); a.href = window.URL.createObjectURL(new Blob([r.data])); a.download = `consultancy_costing.pdf`; a.click();
    } catch { toast.error('Export failed'); }
  };

  // Computed values - OH = oh_pct% of Net; Net = (SubTotal + CNL) / (1 - oh_pct/100)
  const subTotal = (costing.cf_pi || 0) + (costing.cf_copi1 || 0) + (costing.cf_copi2 || 0) + (costing.cf_outside_expert || 0) + (costing.pss || 0) + (costing.oe || 0) + (costing.ce || 0);
  const ohPct = costing.overhead_percent || 20;
  const cnl = costing.cnl || 0;
  const netCost = ohPct < 100 ? (subTotal + cnl) / (1 - ohPct / 100) : subTotal + cnl;
  const overheadAmt = netCost * ohPct / 100;
  const gstAmt = netCost * (costing.gst_percent || 18) / 100;
  const totalCost = netCost + gstAmt;
  const totalPaid = payments.filter(p => p.status === 'Paid').reduce((s, p) => s + p.amount, 0);

  const fmt = (v) => v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (!project) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" onClick={() => navigate('/consultancy')} data-testid="back-to-consultancy"><ArrowLeft size={20} /></Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="cons-detail-heading">{project.project_title}</h2>
          <p className="text-sm text-slate-500">{project.client_name} | {project.nature} | {project.status}</p>
        </div>
      </div>

      <Tabs defaultValue="costing" className="space-y-4" data-testid="cons-tabs">
        <TabsList>
          <TabsTrigger value="costing" data-testid="tab-costing">Costing (Annexure 2)</TabsTrigger>
          <TabsTrigger value="payments" data-testid="tab-payments">Payments</TabsTrigger>
          <TabsTrigger value="info" data-testid="tab-info">Project Info</TabsTrigger>
        </TabsList>

        {/* COSTING */}
        <TabsContent value="costing">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Costing of Consultancy Project</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={downloadPDF} data-testid="export-costing-pdf"><FilePdf size={16} className="mr-1" />Export PDF</Button>
                <Button size="sm" onClick={saveCosting} data-testid="save-costing">Save Costing</Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead className="w-12">S.No</TableHead><TableHead>Particulars</TableHead><TableHead className="w-48 text-right">Amount (INR)</TableHead></TableRow></TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>1</TableCell><TableCell>Consultancy Fee - PI (CF)</TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="cf-pi" value={costing.cf_pi} onChange={e => setCosting({...costing, cf_pi: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>2</TableCell><TableCell>Consultancy Fee - 1st Co-PI</TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="cf-copi1" value={costing.cf_copi1} onChange={e => setCosting({...costing, cf_copi1: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>3</TableCell><TableCell>Consultancy Fee - 2nd Co-PI</TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="cf-copi2" value={costing.cf_copi2} onChange={e => setCosting({...costing, cf_copi2: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>4</TableCell><TableCell>Consultancy Fee - Outside Investigator/Expert</TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="cf-expert" value={costing.cf_outside_expert} onChange={e => setCosting({...costing, cf_outside_expert: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>5</TableCell>
                    <TableCell>
                      <div>Project Staff Salaries (PSS)</div>
                      <Input className="mt-1 text-xs" placeholder="Staff details..." value={costing.pss_details} onChange={e => setCosting({...costing, pss_details: e.target.value})} />
                    </TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="pss" value={costing.pss} onChange={e => setCosting({...costing, pss: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>6</TableCell><TableCell>Operational Expenses (OE)</TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="oe" value={costing.oe} onChange={e => setCosting({...costing, oe: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>7</TableCell><TableCell>Capital Expenditure (CE)</TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="ce" value={costing.ce} onChange={e => setCosting({...costing, ce: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow className="bg-slate-50 font-semibold">
                    <TableCell>8</TableCell><TableCell>Sub Total (1-7)</TableCell><TableCell className="text-right">{fmt(subTotal)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>9</TableCell>
                    <TableCell className="flex items-center gap-2">Overheads <Input type="number" className="w-16 text-center" value={costing.overhead_percent} onChange={e => setCosting({...costing, overhead_percent: parseFloat(e.target.value) || 0})} />% of Net</TableCell>
                    <TableCell className="text-right">{fmt(overheadAmt)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>10</TableCell><TableCell>Contract Negotiation / Legal (CNL)</TableCell>
                    <TableCell className="text-right"><Input type="number" className="text-right w-40 ml-auto" data-testid="cnl" value={costing.cnl} onChange={e => setCosting({...costing, cnl: parseFloat(e.target.value) || 0})} /></TableCell>
                  </TableRow>
                  <TableRow className="bg-slate-50 font-semibold">
                    <TableCell>11</TableCell><TableCell>Net Project Cost (8+9+10)</TableCell><TableCell className="text-right">{fmt(netCost)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell>12</TableCell>
                    <TableCell className="flex items-center gap-2">GST <Input type="number" className="w-16 text-center" value={costing.gst_percent} onChange={e => setCosting({...costing, gst_percent: parseFloat(e.target.value) || 0})} />%</TableCell>
                    <TableCell className="text-right">{fmt(gstAmt)}</TableCell>
                  </TableRow>
                  <TableRow className="bg-slate-900 text-white font-bold">
                    <TableCell className="text-white">13</TableCell><TableCell className="text-white">Total Project Cost (11+12)</TableCell><TableCell className="text-right text-white">{fmt(totalCost)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* PAYMENTS */}
        <TabsContent value="payments">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Payment Tracking</CardTitle>
                <p className="text-sm text-slate-500 mt-1">Total: {fmt(totalCost)} | Paid: {fmt(totalPaid)} | Due: {fmt(totalCost - totalPaid)}</p>
              </div>
              <Dialog open={paymentDialog} onOpenChange={setPaymentDialog}>
                <DialogTrigger asChild><Button size="sm" data-testid="add-payment"><Plus size={16} className="mr-1" />Record Payment</Button></DialogTrigger>
                <DialogContent><DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
                  <form onSubmit={addPayment} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Amount</Label><Input type="number" data-testid="payment-amount" value={paymentForm.amount} onChange={e => setPaymentForm({...paymentForm, amount: parseFloat(e.target.value)})} required /></div>
                      <div className="space-y-2"><Label>Date</Label><Input type="date" value={paymentForm.date} onChange={e => setPaymentForm({...paymentForm, date: e.target.value})} required /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Invoice No.</Label><Input value={paymentForm.invoice_number} onChange={e => setPaymentForm({...paymentForm, invoice_number: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Status</Label>
                        <Select value={paymentForm.status} onValueChange={v => setPaymentForm({...paymentForm, status: v})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="Pending">Pending</SelectItem><SelectItem value="Paid">Paid</SelectItem><SelectItem value="Overdue">Overdue</SelectItem></SelectContent>
                        </Select></div>
                    </div>
                    <div className="space-y-2"><Label>Notes</Label><Textarea value={paymentForm.notes} onChange={e => setPaymentForm({...paymentForm, notes: e.target.value})} rows={2} /></div>
                    <Button type="submit" className="w-full" data-testid="submit-payment">Record</Button>
                  </form></DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {payments.length === 0 ? <p className="text-center py-8 text-slate-500">No payments recorded</p> : (
                <Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Invoice</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead><TableHead>Notes</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                  <TableBody>{payments.map(p => (
                    <TableRow key={p.id}><TableCell>{p.date}</TableCell><TableCell>{p.invoice_number || '-'}</TableCell><TableCell className="text-right font-medium">{fmt(p.amount)}</TableCell>
                      <TableCell><span className={`px-2 py-0.5 text-xs font-medium rounded-sm ${p.status === 'Paid' ? 'bg-green-100 text-green-800' : p.status === 'Overdue' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{p.status}</span></TableCell>
                      <TableCell className="max-w-xs truncate">{p.notes || '-'}</TableCell>
                      <TableCell className="text-right"><Button variant="ghost" size="sm" className="text-red-600" onClick={() => deletePayment(p.id)}><Trash size={14} /></Button></TableCell>
                    </TableRow>
                  ))}</TableBody></Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* INFO */}
        <TabsContent value="info">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader><CardTitle>Project Information</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div><Label className="text-xs text-slate-500">Project Title</Label><p className="font-medium">{project.project_title}</p></div>
                  <div><Label className="text-xs text-slate-500">Objective</Label><p className="text-sm">{project.objective || '-'}</p></div>
                  <div><Label className="text-xs text-slate-500">Methodology</Label><p className="text-sm">{project.methodology || '-'}</p></div>
                  <div><Label className="text-xs text-slate-500">Nature</Label><p className="text-sm">{project.nature}</p></div>
                  <div><Label className="text-xs text-slate-500">Duration</Label><p className="text-sm">{project.duration || '-'} ({project.start_date || '?'} to {project.end_date || '?'})</p></div>
                </div>
                <div className="space-y-3">
                  <div><Label className="text-xs text-slate-500">Client</Label><p className="font-medium">{project.client_name}</p></div>
                  <div><Label className="text-xs text-slate-500">Address</Label><p className="text-sm">{project.client_address || '-'}</p></div>
                  <div><Label className="text-xs text-slate-500">Email</Label><p className="text-sm">{project.client_email || '-'}</p></div>
                  <div><Label className="text-xs text-slate-500">GST</Label><p className="text-sm">{project.client_gst || '-'}</p></div>
                  <div><Label className="text-xs text-slate-500">PO/WO Number</Label><p className="text-sm">{project.po_number || '-'}</p></div>
                  <div><Label className="text-xs text-slate-500">PI</Label><p className="text-sm">{project.pi_name} ({project.pi_employee_id || '-'})</p></div>
                  <div><Label className="text-xs text-slate-500">Co-PIs</Label><p className="text-sm">{project.co_pis || '-'}</p></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ConsultancyDetail;
