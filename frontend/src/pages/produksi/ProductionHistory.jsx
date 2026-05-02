import React, { useEffect, useState, useContext } from 'react';
import api from '../../utils/api';
import { FileText, DownloadCloud, Eye, FlaskConical, Activity, Truck, CheckCircle2, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';
import TableFilter, { applyFilters } from '../../components/common/TableFilter';
import { exportToExcel, formatRupiah, formatTanggal } from '../../utils/exportExcel';
import { handleViewDocument } from '../../utils/documentUtils';
import { AuthContext } from '../../context/AuthContext';

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

const STATUS_MAP = {
    sedang_produksi: { label: 'Produksi',   bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
    sedang_kirim:    { label: 'Pengiriman', bg: '#eff6ff', border: '#93c5fd', text: '#2563eb' },
    selesai:         { label: 'Selesai',    bg: '#f0fdf4', border: '#86efac', text: '#16a34a' },
};

function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || { label: (status||'').replace(/_/g,' '), bg: '#f8fafc', border: '#e2e8f0', text: '#64748b' };
    return <span style={{ fontSize: '11px', fontWeight: 700, background: s.bg, border: `1px solid ${s.border}`, color: s.text, borderRadius: '100px', padding: '3px 10px', whiteSpace: 'nowrap' }}>{s.label}</span>;
}

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', ...style }}>
            {children}
        </div>
    );
}

export default function ProductionHistory() {
    const { user } = useContext(AuthContext);
    const [orders, setOrders]     = useState([]);
    const [loading, setLoading]   = useState(true);
    const [search, setSearch]     = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo]     = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    useEffect(() => { fetchOrders(); }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get('/pesanan');
            setOrders(res.data.filter(o => ['sedang_produksi','sedang_kirim','selesai'].includes(o.status)));
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleOpenLabUpload = async (orderId) => {
        const { value: file } = await Swal.fire({
            title: 'Upload Hasil Uji Lab',
            text: 'Pilih berkas PDF hasil pengujian laboratorium beton',
            input: 'file', inputAttributes: { accept: 'application/pdf' },
            showCancelButton: true, confirmButtonText: 'Unggah Berkas',
            confirmButtonColor: '#f59e0b',
        });
        if (!file) return;
        const { value: notes } = await Swal.fire({
            title: 'Catatan Hasil Uji', input: 'text',
            inputPlaceholder: 'Ringkasan hasil uji (cth: Lulus K-225)',
            showCancelButton: true, confirmButtonColor: '#f59e0b',
        });
        try {
            Swal.fire({ title: 'Mengunggah...', didOpen: () => Swal.showLoading() });
            const fd = new FormData();
            fd.append('document', file);
            fd.append('catatan', notes || '');
            await api.put(`/produksi/${orderId}/uji-lab`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            Swal.fire('Berhasil', 'Hasil uji lab telah diarsipkan.', 'success');
            fetchOrders();
        } catch { Swal.fire('Gagal', 'Gagal mengunggah berkas.', 'error'); }
    };

    const filteredOrders = applyFilters(orders, {
        search, searchKeys: ['id', 'nama_pelanggan', 'nama_proyek'],
        dateFrom, dateTo, dateKey: 'dibuat_pada',
        filters: [{ key: 'status', value: filterStatus }],
    });

    const handleExport = () => {
        exportToExcel(filteredOrders, [
            { header: 'ID', key: 'id' },
            { header: 'Tgl Produksi', key: 'tanggal_produksi', formatter: v => v ? formatTanggal(v) : '-' },
            { header: 'Jam', key: 'waktu_produksi', formatter: v => v || '-' },
            { header: 'Pelanggan', key: 'nama_pelanggan' },
            { header: 'Proyek', key: 'nama_proyek' },
            { header: 'Mutu', key: 'kode_mutu' },
            { header: 'Volume', key: 'volume_m3' },
            { header: 'Total', key: 'total_harga', formatter: v => formatRupiah(v) },
            { header: 'Status', key: 'status', formatter: v => v.replace(/_/g,' ').toUpperCase() },
        ], 'Rekapan_Produksi', 'Rekap Produksi');
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat rekapan produksi...</span>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Rekapan Produksi</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Riwayat lengkap pesanan yang sudah masuk produksi</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={fetchOrders} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={handleExport} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#475569', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                        <DownloadCloud size={13} color="#f59e0b" /> Export Excel
                    </button>
                </div>
            </div>

            {/* Summary Metric Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                {[
                    { label: 'Dalam Produksi', icon: Activity,    color: '#f59e0b', filter: 'sedang_produksi' },
                    { label: 'Pengiriman',      icon: Truck,       color: '#3b82f6', filter: 'sedang_kirim' },
                    { label: 'Selesai',         icon: CheckCircle2, color: '#10b981', filter: 'selesai' },
                ].map(m => {
                    const count = orders.filter(o => o.status === m.filter).length;
                    return (
                        <Panel key={m.label}>
                            <div style={{ padding: '20px 22px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: `${m.color}12`, border: `1px solid ${m.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <m.icon size={16} color={m.color} />
                                    </div>
                                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{m.label}</span>
                                </div>
                                <div style={{ fontSize: '34px', fontWeight: 900, color: '#0f172a' }}>{count}</div>
                            </div>
                        </Panel>
                    );
                })}
            </div>

            {/* Table */}
            <Panel>
                <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <FileText size={16} color="#f59e0b" />
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Data Rekap Pesanan</span>
                </div>

                <div style={{ padding: '14px 20px' }}>
                    <TableFilter
                        searchValue={search} onSearchChange={setSearch}
                        searchPlaceholder="Cari ID, pelanggan, proyek..."
                        dateFrom={dateFrom} onDateFromChange={setDateFrom}
                        dateTo={dateTo} onDateToChange={setDateTo}
                        filters={[{ key: 'status', label: 'Status', value: filterStatus, onChange: setFilterStatus,
                            options: [
                                { value: 'sedang_produksi', label: 'Produksi' },
                                { value: 'sedang_kirim', label: 'Pengiriman' },
                                { value: 'selesai', label: 'Selesai' },
                            ]}]}
                        onReset={() => { setSearch(''); setDateFrom(''); setDateTo(''); setFilterStatus(''); }}
                    />
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {['ID', 'Tgl Produksi', 'Jam', 'Pelanggan', 'Proyek', 'Mutu', 'Volume', 'Status', 'Aksi'].map(h => (
                                    <th key={h} style={{ padding: '12px 16px', textAlign: h === 'Aksi' ? 'right' : 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredOrders.map(order => (
                                <tr key={order.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                    <td style={{ padding: '13px 16px', fontFamily: 'monospace', fontSize: '11px', color: '#94a3b8' }}>{order.id}</td>
                                    <td style={{ padding: '13px 16px', fontSize: '12px', color: '#475569' }}>
                                        {order.tanggal_produksi ? new Date(order.tanggal_produksi).toLocaleDateString('id-ID') : <span style={{ color: '#cbd5e1' }}>—</span>}
                                    </td>
                                    <td style={{ padding: '13px 16px', fontSize: '12px', color: '#d97706', fontWeight: 700 }}>
                                        {order.waktu_produksi || <span style={{ color: '#cbd5e1' }}>—</span>}
                                    </td>
                                    <td style={{ padding: '13px 16px', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{order.nama_pelanggan}</td>
                                    <td style={{ padding: '13px 16px', fontSize: '12px', color: '#475569', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_proyek}</td>
                                    <td style={{ padding: '13px 16px' }}>
                                        <span style={{ fontSize: '12px', fontWeight: 800, background: '#fffbeb', border: '1px solid #fde68a', color: '#d97706', borderRadius: '6px', padding: '3px 8px' }}>{order.kode_mutu}</span>
                                    </td>
                                    <td style={{ padding: '13px 16px', fontSize: '15px', fontWeight: 900, color: '#f59e0b' }}>{order.volume_m3} <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>m³</span></td>
                                    <td style={{ padding: '13px 16px' }}><StatusBadge status={order.status} /></td>
                                    <td style={{ padding: '13px 16px', textAlign: 'right' }}>
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                                            <button onClick={() => handleOpenLabUpload(order.id)}
                                                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#059669', transition: 'all 0.2s' }}
                                                onMouseEnter={e => { e.currentTarget.style.borderColor = '#10b981'; e.currentTarget.style.background = '#d1fae5'; }}
                                                onMouseLeave={e => { e.currentTarget.style.borderColor = '#a7f3d0'; e.currentTarget.style.background = '#ecfdf5'; }}>
                                                <FlaskConical size={11} /> Uji Lab
                                            </button>
                                            <button onClick={() => handleViewDocument(order.id, user)}
                                                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#475569', transition: 'all 0.2s' }}
                                                onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                                                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                                                <Eye size={11} /> Dokumen
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredOrders.length === 0 && (
                                <tr><td colSpan="9" style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>Tidak ada data rekapan produksi.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Panel>
        </div>
    );
}
