import React, { useEffect, useState, useContext } from 'react';
import api from '../../utils/api';
import {
    PackageOpen, Clock, AlertTriangle, CheckCircle, CheckCircle2,
    Plus, Check, DollarSign, FileText, Users, Package, RefreshCw,
    ShieldCheck, Truck, ClipboardList
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import { AuthContext } from '../../context/AuthContext';

// ── Shared atoms ──────────────────────────────────────────────────────────────
function Panel({ children, style = {}, noHover = false }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={!noHover ? e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; } : undefined}
            onMouseLeave={!noHover ? e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; } : undefined}
        >{children}</div>
    );
}

function ColumnHeader({ icon: Icon, label, count, accentColor = '#f59e0b' }) {
    return (
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#fafafa' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: `${accentColor}14`, border: `1px solid ${accentColor}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={15} color={accentColor} />
                </div>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{label}</span>
            </div>
            <span style={{ fontSize: '12px', fontWeight: 800, background: accentColor, color: accentColor === '#f59e0b' ? '#0f172a' : '#fff', borderRadius: '100px', padding: '2px 10px', minWidth: '24px', textAlign: 'center' }}>
                {count}
            </span>
        </div>
    );
}

function EmptyState({ text, sub }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', gap: '12px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ClipboardList size={22} color="#cbd5e1" />
            </div>
            <p style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textAlign: 'center' }}>{text}</p>
            {sub && <p style={{ fontSize: '11px', color: '#cbd5e1', textAlign: 'center' }}>{sub}</p>}
        </div>
    );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function PurchaseRequestMonitor() {
    const { user } = useContext(AuthContext);
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);

    const isFinance = user?.role === 'admin_keuangan';

    useEffect(() => { fetchRequests(); }, []);

    const fetchRequests = async () => {
        setLoading(true);
        try { 
            const res = await api.get('/pengajuan-stok'); 
            const flattened = res.data.flatMap(r => r.items.map(i => ({
                id: r.nomor_pengajuan,
                item_name: i.nama_bahan,
                quantity: r.status === 'menunggu' ? i.qty_diajukan : i.qty_dibeli || i.qty_diajukan,
                received_quantity: i.qty_diterima,
                unit: 'Kg/Ltr',
                status: r.status === 'menunggu' ? 'pending' : (r.status === 'menunggu_tiba' ? 'approved' : (r.status === 'selesai' ? 'received' : r.status)),
                requester_name: r.nama_pengaju || r.diajukan_oleh,
                created_at: r.dibuat_pada,
                updated_at: r.dibuat_pada,
                notes: i.alasan,
                total_cost: 0, 
                vendor_name: '',
                ...i
            })));
            setRequests(flattened); 
        }
        catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleApprove = async (id, itemName) => {
        const { value: formValues } = await Swal.fire({
            title: 'Konfirmasi Pembelian Material',
            html: `
                <div style="text-align:left">
                    <p style="font-size:12px;color:#64748b;margin-bottom:12px">Kebutuhan: <strong>${itemName}</strong></p>
                    <input id="swal-input1" class="swal2-input" placeholder="Total Biaya (Rp)" type="number" style="margin:0 0 8px;width:100%">
                    <input id="swal-input2" class="swal2-input" placeholder="Nama Supplier / Toko" type="text" style="margin:0 0 8px;width:100%">
                    <textarea id="swal-input3" class="swal2-textarea" placeholder="Catatan Tambahan (cth: Nomor Nota)" style="margin:0;width:100%"></textarea>
                </div>
            `,
            focusConfirm: false, showCancelButton: true,
            confirmButtonText: 'Setujui & Catat', cancelButtonText: 'Batal',
            confirmButtonColor: '#f59e0b',
            preConfirm: () => [
                document.getElementById('swal-input1').value,
                document.getElementById('swal-input2').value,
                document.getElementById('swal-input3').value,
            ],
        });

        if (!formValues) return;
        const [totalCost, vendor, notes] = formValues;
        if (!totalCost || !vendor) { Swal.fire('Data Kurang', 'Harap isi nominal biaya dan nama supplier.', 'warning'); return; }

        try {
            const reqGroup = requests.find(r => r.id === id);
            await api.put(`/pengajuan-stok/${id}/setujui`, {
                pembelian: [{ nama_bahan: itemName, qty_dibeli: reqGroup ? reqGroup.qty_diajukan : 0, total_biaya: parseFloat(totalCost), catatan: vendor }]
            });
            Swal.fire('Pembelian Tercatat!', 'Data pengadaan disahkan. Tim Produksi akan menerima notifikasi.', 'success');
            fetchRequests();
        } catch { Swal.fire('Gagal', 'Sistem gagal memproses persetujuan.', 'error'); }
    };

    const handleReceive = async (id, itemName) => {
        const { value: qty } = await Swal.fire({
            title: 'Konfirmasi Kedatangan Barang',
            text: `Masukkan kuantitas aktual ${itemName} yang tiba:`,
            input: 'number', inputAttributes: { step: '0.01', min: '0' },
            showCancelButton: true,
            confirmButtonText: 'Sahkan Penerimaan', cancelButtonText: 'Batal',
            confirmButtonColor: '#10b981',
        });
        if (!qty) return;
        try {
            await api.post(`/pengajuan-stok/terima`, { 
                nomor_pengajuan: id,
                nama_bahan: itemName,
                qty_diterima: parseFloat(qty) 
            });
            Swal.fire('Stok Ditambahkan!', 'Material resmi masuk ke inventaris.', 'success');
            fetchRequests();
        } catch { Swal.fire('Gagal', 'Gagal memproses penerimaan.', 'error'); }
    };

    const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat pengajuan...</span>
        </div>
    );

    const pending = requests.filter(r => r.status === 'pending');
    const approved = requests.filter(r => r.status === 'approved');
    const received = requests.filter(r => r.status === 'received');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* ── Page Header ── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>
                        {isFinance ? 'Verifikasi Pengadaan Stok' : 'Monitoring Pengajuan Stok'}
                    </h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>
                        {isFinance ? 'Tinjau, setujui, dan catat pembelian material produksi'
                            : 'Pantau status pengajuan restock material di lapangan'}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={fetchRequests} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#0f172a'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    {!isFinance && (
                        <Link to="/staff/inventory" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', borderRadius: '10px', padding: '9px 18px', textDecoration: 'none', fontSize: '12px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.25)', transition: 'all 0.2s' }}
                            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                            <Plus size={13} /> Ajukan Restock
                        </Link>
                    )}
                </div>
            </div>

            {/* ── Alert for pending (Finance view) ── */}
            {isFinance && pending.length > 0 && (
                <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderLeft: '4px solid #f59e0b', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <AlertTriangle size={17} color="#d97706" />
                    <div>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#92400e' }}>{pending.length} pengajuan menunggu otorisasi Anda</div>
                        <div style={{ fontSize: '11px', color: '#b45309', marginTop: '2px' }}>Tinjau dan setujui di kolom kiri untuk mencairkan anggaran.</div>
                    </div>
                </div>
            )}

            {/* ── 3 Column Kanban ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>

                {/* ── COL 1: Pending ── */}
                <Panel>
                    <ColumnHeader
                        icon={Clock}
                        label={isFinance ? 'Butuh Persetujuan' : 'Menunggu Keuangan'}
                        count={pending.length}
                        accentColor="#f59e0b"
                    />
                    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '350px' }}>
                        {pending.length === 0
                            ? <EmptyState text="Tidak ada pengajuan aktif" sub="Pengajuan baru akan muncul di sini" />
                            : pending.map(req => (
                                <PendingCard key={req.id} req={req} isFinance={isFinance} onApprove={() => handleApprove(req.id, req.item_name)} />
                            ))
                        }
                    </div>
                </Panel>

                {/* ── COL 2: Approved / In Transit ── */}
                <Panel>
                    <ColumnHeader
                        icon={isFinance ? DollarSign : Truck}
                        label={isFinance ? 'Tercatat (Dibayar)' : 'Dalam Perjalanan'}
                        count={approved.length}
                        accentColor="#3b82f6"
                    />
                    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '350px' }}>
                        {approved.length === 0
                            ? <EmptyState text={isFinance ? 'Belum ada transaksi' : 'Tidak ada pengiriman'} />
                            : approved.map(req => (
                                <ApprovedCard key={req.id} req={req} isFinance={isFinance} onReceive={() => handleReceive(req.id, req.item_name)} />
                            ))
                        }
                    </div>
                </Panel>

                {/* ── COL 3: Received ── */}
                <Panel>
                    <ColumnHeader icon={CheckCircle2} label="Barang Tiba (Riwayat)" count={received.length} accentColor="#10b981" />
                    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '350px', maxHeight: '520px', overflowY: 'auto' }}>
                        {received.length === 0
                            ? <EmptyState text="Belum ada riwayat penerimaan" />
                            : received.map(req => (
                                <ReceivedCard key={req.id} req={req} />
                            ))
                        }
                    </div>
                </Panel>
            </div>
        </div>
    );
}

// ── Card Components ───────────────────────────────────────────────────────────

function PendingCard({ req, isFinance, onApprove }) {
    return (
        <div style={{ border: '1px solid #fde68a', background: '#fffbeb', borderRadius: '12px', padding: '14px 16px', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(245,158,11,0.12)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#fde68a'; e.currentTarget.style.boxShadow = 'none'; }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#d97706', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    {req.requester_name || 'Tim Produksi'}
                </div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Clock size={9} /> {new Date(req.created_at).toLocaleDateString('id-ID')}
                </div>
            </div>

            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>{req.item_name}</div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: '#f59e0b', marginBottom: '10px' }}>
                {req.quantity} <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>{req.unit || 'Unit'}</span>
            </div>

            {req.notes && (
                <div style={{ background: '#fff', border: '1px solid #fde68a', borderRadius: '8px', padding: '8px 10px', marginBottom: '10px', fontSize: '11px', color: '#64748b', fontStyle: 'italic' }}>
                    📝 {req.notes}
                </div>
            )}

            {isFinance && (
                <button onClick={onApprove}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '9px', padding: '10px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.25)', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                    <ShieldCheck size={13} /> Proses & Setujui
                </button>
            )}
        </div>
    );
}

function ApprovedCard({ req, isFinance, onReceive }) {
    return (
        <div style={{ border: '1px solid #bfdbfe', background: '#eff6ff', borderRadius: '12px', padding: '14px 16px', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#93c5fd'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(59,130,246,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#bfdbfe'; e.currentTarget.style.boxShadow = 'none'; }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '10px', fontWeight: 800, background: '#3b82f6', color: '#fff', borderRadius: '100px', padding: '2px 10px' }}>
                    {isFinance ? 'DIBAYAR' : 'DALAM PERJALANAN'}
                </span>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>{new Date(req.created_at).toLocaleDateString('id-ID')}</div>
            </div>

            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>{req.item_name}</div>
            <div style={{ fontSize: '20px', fontWeight: 900, color: '#2563eb', marginBottom: '10px' }}>
                {req.quantity} <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>{req.unit || 'Unit'}</span>
            </div>

            <div style={{ background: '#fff', border: '1px solid #bfdbfe', borderRadius: '9px', padding: '10px 12px', marginBottom: isFinance ? 0 : '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Total Biaya</span>
                    <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>Rp {Number(req.total_cost || 0).toLocaleString('id-ID')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Supplier</span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', maxWidth: '110px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.vendor_name || '—'}</span>
                </div>
            </div>

            {!isFinance && (
                <button onClick={onReceive}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: '9px', padding: '10px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#fff', boxShadow: '0 4px 12px rgba(16,185,129,0.25)', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                    <PackageOpen size={13} /> Konfirmasi Kedatangan
                </button>
            )}
        </div>
    );
}

function ReceivedCard({ req }) {
    return (
        <div style={{ border: '1px solid #bbf7d0', background: '#f0fdf4', borderRadius: '12px', padding: '13px 16px', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = '#86efac'; e.currentTarget.style.boxShadow = '0 4px 14px rgba(16,185,129,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#bbf7d0'; e.currentTarget.style.boxShadow = 'none'; }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <CheckCircle2 size={14} color="#16a34a" />
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>{new Date(req.updated_at).toLocaleDateString('id-ID')}</div>
            </div>

            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>{req.item_name}</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#16a34a', marginBottom: '6px' }}>
                +{req.received_quantity} <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>{req.unit || 'Qty'}</span>
            </div>
            <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>
                Verified by {req.approver_name || 'Admin Keuangan'}
            </div>
        </div>
    );
}
