import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import {
    Boxes, AlertTriangle, CheckCircle2, Clock, DownloadCloud,
    ShieldCheck, Eye, RefreshCw, PackageSearch, TrendingDown
} from 'lucide-react';
import Swal from 'sweetalert2';
import { exportToExcel, formatRupiah, formatTanggal } from '../../utils/exportExcel';

// ── Atoms ──────────────────────────────────────────────────────────────────────
function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.08)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.25)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}>
            {children}
        </div>
    );
}

function PanelHeader({ icon: Icon, title, iconColor = '#f59e0b', badge, children }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #f1f5f9', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: `${iconColor}14`, border: `1px solid ${iconColor}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={15} color={iconColor} />
                </div>
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{title}</span>
                {badge != null && <span style={{ fontSize: '11px', fontWeight: 700, background: iconColor, color: iconColor === '#f59e0b' ? '#0f172a' : '#fff', borderRadius: '100px', padding: '2px 9px' }}>{badge}</span>}
            </div>
            {children}
        </div>
    );
}

// ── Main ───────────────────────────────────────────────────────────────────────
export default function FinanceInventory() {
    const [inventory, setInventory] = useState([]);
    const [requests,  setRequests]  = useState([]);
    const [loading,   setLoading]   = useState(true);
    const [tab,       setTab]       = useState('pending');

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [resInv, resReq] = await Promise.all([
                api.get('/inventory'),
                api.get('/purchase-requests'),
            ]);
            setInventory(resInv.data);
            const flattened = resReq.data.flatMap(r => r.items.map(i => ({
                id: r.nomor_pengajuan,
                nomor_pengajuan: r.nomor_pengajuan,
                item_name: i.nama_bahan,
                quantity: i.qty_dibeli || i.qty_diajukan,
                received_quantity: i.qty_diterima,
                unit: 'Kg/Ltr',
                status: r.status === 'menunggu' ? 'pending' : (r.status === 'menunggu_tiba' ? 'approved' : (r.status === 'selesai' ? 'received' : r.status)),
                requester_name: r.nama_pengaju || r.diajukan_oleh,
                created_at: r.dibuat_pada,
                total_cost: 0,
                vendor_name: 'Vendor',
                notes: i.alasan,
                ...i
            })));
            setRequests(flattened);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    // ── Approve: HANYA keuangan, input harga & supplier wajib ─────────────────
    const handleApprove = async (id, itemName, qty, unit) => {
        const { value: formValues } = await Swal.fire({
            title: 'Otorisasi Pembelian Material',
            html: `
                <div style="text-align:left;padding:4px 0">
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;margin-bottom:16px">
                        <div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px">Kebutuhan yang Diajukan</div>
                        <div style="font-size:16px;font-weight:900;color:#0f172a">${itemName}</div>
                        <div style="font-size:13px;font-weight:700;color:#f59e0b">${qty} ${unit || 'unit'}</div>
                    </div>
                    <label style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px">Total Biaya Pembelian (Rp) *</label>
                    <input id="swal-cost" class="swal2-input" type="number" min="0" placeholder="Contoh: 5000000" style="margin:6px 0 14px;width:100%">
                    <label style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px">Nama Supplier / Toko *</label>
                    <input id="swal-vendor" class="swal2-input" type="text" placeholder="Contoh: PT. Supplier Jaya" style="margin:6px 0 14px;width:100%">
                    <label style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px">Nomor Nota / Catatan</label>
                    <textarea id="swal-notes" class="swal2-textarea" placeholder="Nomor nota, tanggal kirim, dsb. (Opsional)" style="margin:6px 0 0;width:100%;height:68px"></textarea>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: '✅ Setujui & Cairkan Dana',
            cancelButtonText: 'Tahan Dulu',
            confirmButtonColor: '#f59e0b',
            preConfirm: () => {
                const cost   = document.getElementById('swal-cost').value;
                const vendor = document.getElementById('swal-vendor').value.trim();
                const notes  = document.getElementById('swal-notes').value;
                if (!cost || parseFloat(cost) <= 0) {
                    Swal.showValidationMessage('Total biaya wajib diisi dan lebih dari 0');
                    return false;
                }
                if (!vendor) {
                    Swal.showValidationMessage('Nama supplier wajib diisi');
                    return false;
                }
                return { cost: parseFloat(cost), vendor, notes };
            },
        });
        if (!formValues) return;
        try {
            await api.put(`/purchase-requests/${id}/setujui`, {
                pembelian: [{
                    nama_bahan: itemName,
                    qty_dibeli: qty,
                    total_biaya: formValues.cost,
                    catatan: formValues.notes + (formValues.vendor ? ` (Supplier: ${formValues.vendor})` : '')
                }]
            });
            Swal.fire({
                icon: 'success',
                title: 'Dana Dicairkan!',
                html: `<p style="font-size:13px;color:#64748b">Pengadaan <strong>${itemName}</strong> disetujui.<br>Tim Produksi akan konfirmasi kedatangan barang.</p>`,
                confirmButtonColor: '#f59e0b',
            });
            fetchData();
        } catch (err) {
            Swal.fire('Gagal', err?.response?.data?.message || 'Terjadi kesalahan sistem.', 'error');
        }
    };

    const handleExport = () => {
        const cols = [
            { header: 'Material',     key: 'item_name' },
            { header: 'Dipesan',      key: 'quantity' },
            { header: 'Diterima',     key: 'received_quantity', formatter: v => v || '-' },
            { header: 'Satuan',       key: 'unit', formatter: v => v || '-' },
            { header: 'Total Biaya',  key: 'total_cost', formatter: v => v ? `Rp ${Number(v).toLocaleString('id-ID')}` : '-' },
            { header: 'Supplier',     key: 'vendor_name', formatter: v => v || '-' },
            { header: 'Diajukan',     key: 'created_at', formatter: formatTanggal },
            { header: 'Status',       key: 'status', formatter: v => ({ pending:'Menunggu', approved:'Disetujui', received:'Selesai' }[v] || v) },
        ];
        exportToExcel(requests.filter(r => r.status === 'received'), cols, 'Riwayat_Pengadaan_Material', 'Pengadaan Material');
    };

    const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat data stok...</span>
        </div>
    );

    const pending  = requests.filter(r => r.status === 'pending');
    const approved = requests.filter(r => r.status === 'approved');
    const received = requests.filter(r => r.status === 'received');

    const TABS = [
        { key: 'pending',  label: 'Perlu Disetujui',    count: pending.length,  color: '#f59e0b', icon: Clock },
        { key: 'approved', label: 'Menunggu Barang Tiba', count: approved.length, color: '#3b82f6', icon: Eye },
        { key: 'received', label: 'Selesai / Riwayat',    count: received.length, color: '#10b981', icon: CheckCircle2 },
    ];
    const activeReqs = { pending, approved, received }[tab] || [];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Stok & Pengadaan Material</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Monitor kondisi gudang · Otorisasi pembelian · Lacak riwayat pengadaan</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={handleExport}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#475569', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                        <DownloadCloud size={13} color="#f59e0b" /> Export Riwayat
                    </button>
                    <button onClick={fetchData}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                </div>
            </div>

            {/* ── Alert pending ── */}
            {pending.length > 0 && (
                <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderLeft: '4px solid #f59e0b', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <AlertTriangle size={18} color="#d97706" />
                    <div>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#92400e' }}>
                            {pending.length} pengajuan menunggu otorisasi Anda
                        </div>
                        <div style={{ fontSize: '11px', color: '#b45309', marginTop: '2px' }}>
                            Tinjau dan setujui di tab "Perlu Disetujui". Tim Produksi akan mengkonfirmasi kedatangan fisik barang.
                        </div>
                    </div>
                </div>
            )}

            {/* ── 2-col: Stok kiri + Pengajuan kanan ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '16px', alignItems: 'start' }}>

                {/* ── LEFT: Kondisi Stok ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', position: 'sticky', top: '80px' }}>
                    <Panel>
                        <PanelHeader icon={Boxes} title="Kondisi Gudang" iconColor="#10b981" />
                        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '560px', overflowY: 'auto' }}>
                            {inventory.length === 0
                                ? <div style={{ textAlign: 'center', padding: '24px', color: '#94a3b8', fontSize: '12px' }}>Data stok belum tersedia</div>
                                : inventory.map(item => {
                                    const qty    = Number(item.quantity);
                                    const min    = Number(item.min_stock_level);
                                    const isCrit = qty <= min;
                                    const isWarn = qty <= min * 1.5 && !isCrit;
                                    const pct    = Math.min(100, (qty / Math.max(min * 4, 1)) * 100);
                                    const hasPR  = requests.some(r => r.item_name === item.item_name && ['pending','approved'].includes(r.status));
                                    const barClr = isCrit ? '#ef4444' : isWarn ? '#f59e0b' : '#10b981';

                                    return (
                                        <div key={item.id} style={{ background: isCrit ? '#fef2f2' : '#f8fafc', border: `1px solid ${isCrit ? '#fca5a5' : '#e2e8f0'}`, borderRadius: '12px', padding: '12px 14px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                                <div>
                                                    <div style={{ fontSize: '12px', fontWeight: 800, color: isCrit ? '#991b1b' : '#0f172a' }}>{item.item_name}</div>
                                                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>Min: {min.toLocaleString('id-ID')} {item.unit}</div>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <span style={{ fontSize: '18px', fontWeight: 900, color: isCrit ? '#ef4444' : '#0f172a' }}>{qty.toLocaleString('id-ID')}</span>
                                                    <span style={{ fontSize: '10px', color: '#94a3b8', marginLeft: '3px' }}>{item.unit}</span>
                                                </div>
                                            </div>
                                            <div style={{ height: '5px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden', marginBottom: '6px' }}>
                                                <div style={{ height: '100%', background: barClr, width: `${pct}%`, borderRadius: '3px', transition: 'width 0.9s ease' }} />
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontSize: '10px', fontWeight: 700, color: isCrit ? '#ef4444' : isWarn ? '#d97706' : '#16a34a' }}>
                                                    {isCrit ? '⚠ KRITIS' : isWarn ? '⚡ PERHATIAN' : '✓ AMAN'}
                                                </span>
                                                {hasPR && (
                                                    <span style={{ fontSize: '9px', fontWeight: 700, background: '#eff6ff', border: '1px solid #93c5fd', color: '#2563eb', borderRadius: '100px', padding: '1px 7px' }}>
                                                        PR Aktif
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            }
                        </div>
                    </Panel>

                    {/* Metric cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        {[
                            { label: 'Kritis', value: inventory.filter(i => Number(i.quantity) <= Number(i.min_stock_level)).length, color: '#ef4444', bg: '#fef2f2' },
                            { label: 'PR Aktif', value: pending.length + approved.length, color: '#f59e0b', bg: '#fffbeb' },
                        ].map(m => (
                            <div key={m.label} style={{ background: m.bg, border: `1px solid ${m.color}30`, borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
                                <div style={{ fontSize: '24px', fontWeight: 900, color: m.color }}>{m.value}</div>
                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginTop: '2px' }}>{m.label}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── RIGHT: Pengajuan dengan Tab ── */}
                <Panel>
                    {/* Tab bar */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', borderBottom: '1px solid #f1f5f9' }}>
                        {TABS.map(t => {
                            const TabIcon = t.icon;
                            return (
                                <button key={t.key} onClick={() => setTab(t.key)} style={{
                                    padding: '14px 8px', border: 'none', cursor: 'pointer', transition: 'all 0.18s',
                                    background: tab === t.key ? '#fff' : '#fafafa',
                                    borderBottom: `2px solid ${tab === t.key ? t.color : 'transparent'}`,
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <TabIcon size={13} color={tab === t.key ? t.color : '#cbd5e1'} />
                                        <span style={{ fontSize: '18px', fontWeight: 900, color: tab === t.key ? t.color : '#cbd5e1' }}>{t.count}</span>
                                    </div>
                                    <span style={{ fontSize: '11px', fontWeight: 700, color: tab === t.key ? '#0f172a' : '#94a3b8' }}>{t.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Content */}
                    <div style={{ padding: '16px', minHeight: '420px' }}>
                        {activeReqs.length === 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px', gap: '12px' }}>
                                <div style={{ width: '52px', height: '52px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <PackageSearch size={24} color="#cbd5e1" />
                                </div>
                                <p style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8', textAlign: 'center' }}>
                                    {tab === 'pending' ? 'Tidak ada pengajuan yang perlu disetujui'
                                     : tab === 'approved' ? 'Tidak ada pengadaan yang sedang menunggu kedatangan'
                                     : 'Belum ada riwayat pengadaan'}
                                </p>
                                {tab === 'approved' && (
                                    <p style={{ fontSize: '11px', color: '#cbd5e1', textAlign: 'center' }}>
                                        Setelah Anda setujui pengajuan, Tim Produksi akan konfirmasi kedatangan fisik barang di halaman mereka.
                                    </p>
                                )}
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                                {activeReqs.map(req => (
                                    <PRCard
                                        key={req.id}
                                        req={req}
                                        tab={tab}
                                        onApprove={() => handleApprove(req.id, req.item_name, req.quantity, req.unit)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </Panel>
            </div>
        </div>
    );
}

// ── PR Card component ──────────────────────────────────────────────────────────
function PRCard({ req, tab, onApprove }) {
    const configs = {
        pending:  { border: '#fde68a', bg: '#fffbeb', badge: { text: 'MENUNGGU OTORISASI', color: '#92400e', bg: '#fef3c7' } },
        approved: { border: '#bfdbfe', bg: '#eff6ff', badge: { text: 'DANA DICAIRKAN',      color: '#1e40af', bg: '#dbeafe' } },
        received: { border: '#bbf7d0', bg: '#f0fdf4', badge: { text: 'SELESAI',             color: '#166534', bg: '#dcfce7' } },
    };
    const cfg = configs[tab];

    return (
        <div style={{ border: `1px solid ${cfg.border}`, background: cfg.bg, borderRadius: '14px', padding: '16px', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.07)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}>

            {/* Badge + Tanggal */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '9px', fontWeight: 800, background: cfg.badge.bg, color: cfg.badge.color, borderRadius: '100px', padding: '2px 9px', letterSpacing: '0.5px' }}>
                    {cfg.badge.text}
                </span>
                <span style={{ fontSize: '10px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Clock size={9} />
                    {new Date(req.created_at).toLocaleDateString('id-ID')}
                </span>
            </div>

            {/* Item */}
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '2px' }}>{req.item_name}</div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#94a3b8', marginBottom: '2px' }}>Diajukan oleh: {req.requester_name || 'Tim Produksi'}</div>

            {/* Qty */}
            <div style={{ fontSize: '24px', fontWeight: 900, color: tab === 'pending' ? '#f59e0b' : tab === 'approved' ? '#2563eb' : '#16a34a', marginBottom: '10px' }}>
                {Number(req.quantity).toLocaleString('id-ID')}
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>{req.unit || 'unit'}</span>
            </div>

            {req.notes && tab === 'pending' && (
                <div style={{ background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.06)', borderRadius: '8px', padding: '7px 10px', marginBottom: '10px', fontSize: '11px', color: '#64748b', fontStyle: 'italic' }}>
                    📝 {req.notes}
                </div>
            )}

            {/* Approved/Received detail */}
            {(tab === 'approved' || tab === 'received') && (
                <div style={{ background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.06)', borderRadius: '10px', padding: '10px 12px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Total Biaya</span>
                        <span style={{ fontSize: '12px', fontWeight: 900, color: '#0f172a' }}>Rp {Number(req.total_cost || 0).toLocaleString('id-ID')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: tab === 'received' ? '5px' : 0 }}>
                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Supplier</span>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>{req.vendor_name || '—'}</span>
                    </div>
                    {tab === 'received' && req.received_quantity && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(0,0,0,0.06)', paddingTop: '5px', marginTop: '5px' }}>
                            <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Diterima Aktual</span>
                            <span style={{ fontSize: '12px', fontWeight: 900, color: Number(req.received_quantity) < Number(req.quantity) ? '#f59e0b' : '#16a34a' }}>
                                {Number(req.received_quantity).toLocaleString('id-ID')} {req.unit}
                                {Number(req.received_quantity) < Number(req.quantity) && ' ⚠'}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* Action */}
            {tab === 'pending' && (
                <button onClick={onApprove}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', padding: '11px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.25)', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                    <ShieldCheck size={14} /> Setujui & Input Harga
                </button>
            )}

            {tab === 'approved' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '9px', padding: '9px 12px' }}>
                    <TrendingDown size={13} color="#3b82f6" />
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#1d4ed8' }}>
                        Menunggu konfirmasi fisik dari Tim Produksi
                    </span>
                </div>
            )}
        </div>
    );
}
