import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import {
    BarChart3, TrendingUp, DollarSign, FileText, Download,
    Filter, Wallet, RefreshCw, CheckCircle2, Clock, AlertCircle
} from 'lucide-react';
import { exportToExcel, formatRupiah, formatTanggal } from '../../utils/exportExcel';

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}>
            {children}
        </div>
    );
}

const STATUS_LABEL = {
    menunggu_survei:             'Survei',
    menunggu_pembayaran:         'Menunggu Bayar',
    review_pembayaran:           'Verifikasi Bayar',
    antrian_produksi:            'Antrean',
    sedang_produksi:             'Produksi',
    sedang_kirim:                'Dikirim',
    menunggu_pelunasan:          'Pelunasan',
    review_pelunasan:            'Verif. Pelunasan',
    menunggu_konfirmasi_selesai: 'Konfirm. Selesai',
    selesai:                     'Selesai',
    dibatalkan:                  'Batal',
};

const STATUS_COLORS = {
    menunggu_survei:             { bg: '#f5f3ff', text: '#7c3aed', border: '#c4b5fd' },
    menunggu_pembayaran:         { bg: '#fffbeb', text: '#d97706', border: '#fcd34d' },
    review_pembayaran:           { bg: '#eff6ff', text: '#2563eb', border: '#93c5fd' },
    antrian_produksi:            { bg: '#fff7ed', text: '#ea580c', border: '#fdba74' },
    sedang_produksi:             { bg: '#eff6ff', text: '#2563eb', border: '#93c5fd' },
    sedang_kirim:                { bg: '#ecfdf5', text: '#059669', border: '#6ee7b7' },
    menunggu_pelunasan:          { bg: '#fff1f2', text: '#e11d48', border: '#fda4af' },
    review_pelunasan:            { bg: '#eff6ff', text: '#2563eb', border: '#93c5fd' },
    menunggu_konfirmasi_selesai: { bg: '#f0fdf4', text: '#059669', border: '#6ee7b7' },
    selesai:                     { bg: '#f0fdf4', text: '#16a34a', border: '#86efac' },
    dibatalkan:                  { bg: '#f8fafc', text: '#94a3b8', border: '#e2e8f0' },
};

function StatusBadge({ status }) {
    const c = STATUS_COLORS[status] || { bg: '#f8fafc', text: '#64748b', border: '#e2e8f0' };
    return (
        <span style={{ fontSize: '11px', fontWeight: 700, background: c.bg, color: c.text, border: `1px solid ${c.border}`, borderRadius: '100px', padding: '3px 10px', whiteSpace: 'nowrap' }}>
            {STATUS_LABEL[status] || status?.replace(/_/g, ' ')}
        </span>
    );
}

// Badge status kecil per komponen bayar




const rp = (v) => v ? formatRupiah(v) : '-';

export default function FinanceReports() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    useEffect(() => { fetchData(); }, []);

    const fetchData = async (from = startDate, to = endDate) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (from) params.append('from', from);
            if (to) params.append('to', to);
            const res = await api.get(`/pembayaran/laporan?${params.toString()}`);
            setOrders(res.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleFilter = () => fetchData(startDate, endDate);
    const handleReset = () => { setStartDate(''); setEndDate(''); fetchData('', ''); };

    // Hitung summary dari data per order
    const summary = {
        totalRevenue: orders.reduce((s, o) => s + parseFloat(o.total_terbayar || 0), 0),
        totalPiutang: orders.filter(o => parseFloat(o.sisa_piutang) > 0).reduce((s, o) => s + parseFloat(o.sisa_piutang), 0),
        countOrders: orders.length,
        lunas: orders.filter(o => {
            if (o.payment_method === 'tunai') return o.cash_status === 'disetujui';
            if (o.payment_method === 'tempo') return o.pelunasan_status === 'disetujui';
            return o.dp_status === 'disetujui' && o.pelunasan_status === 'disetujui';
        }).length,
    };

    const handleExport = () => {
        const cols = [
            { header: 'No. Pesanan', key: 'order_id' },
            { header: 'Tanggal', key: 'order_date', formatter: formatTanggal },
            { header: 'Pelanggan', key: 'customer_name' },
            { header: 'Proyek', key: 'project_name' },
            { header: 'Metode', key: 'payment_method', formatter: v => v?.toUpperCase() },
            { header: 'Total Pesanan', key: 'total_price', formatter: rp },
            { header: 'DP Tagihan', key: 'dp_tagihan', formatter: rp },
            { header: 'DP Terbayar', key: 'dp_terbayar', formatter: rp },
            { header: 'Pelunasan', key: 'pelunasan_terbayar', formatter: rp },
            { header: 'Total Masuk', key: 'total_terbayar', formatter: rp },
            { header: 'Sisa Piutang', key: 'sisa_piutang', formatter: rp },
            { header: 'Status Order', key: 'order_status' },
        ];
        exportToExcel(orders, cols, `Laporan_Keuangan_${startDate || 'Awal'}_${endDate || 'Akhir'}`, 'Laporan Keuangan');
    };

    const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}} input[type="date"]:focus{border-color:#f59e0b!important;outline:none;box-shadow:0 0 0 3px rgba(245,158,11,0.1)!important;}`;
    const inputStyle = { width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 600, color: '#0f172a', outline: 'none', transition: 'all 0.2s', boxSizing: 'border-box', fontFamily: "'Outfit', sans-serif" };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat laporan...</span>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out', paddingBottom: '20px' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Laporan Keuangan Global</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>1 baris = 1 pesanan · Status DP & Pelunasan terlihat sekaligus</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => fetchData(startDate, endDate)} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={handleExport} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.25)', transition: 'all 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                        <Download size={13} /> Export Excel
                    </button>
                </div>
            </div>

            {/* Filter */}
            <Panel>
                <div style={{ padding: '16px 22px', display: 'flex', alignItems: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                    <Filter size={16} color="#94a3b8" style={{ marginBottom: '8px', flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: '160px' }}>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>Mulai Tanggal</label>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={inputStyle} />
                    </div>
                    <div style={{ flex: 1, minWidth: '160px' }}>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>Sampai Tanggal</label>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={inputStyle} />
                    </div>
                    <button onClick={handleFilter} style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a', transition: 'all 0.2s' }}>
                        Terapkan
                    </button>
                    <button onClick={handleReset} style={{ padding: '10px 16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        Reset
                    </button>
                </div>
            </Panel>

            {/* Summary Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
                {[
                    { icon: TrendingUp, label: 'Pemasukan Masuk', value: formatRupiah(summary.totalRevenue), sub: 'Total terbayar', color: '#10b981' },
                    { icon: Wallet, label: 'Sisa Piutang', value: formatRupiah(summary.totalPiutang), sub: 'Belum terlunasi', color: '#ef4444' },
                    { icon: FileText, label: 'Total Pesanan', value: `${summary.countOrders} Order`, sub: 'Dalam periode ini', color: '#3b82f6' },
                    { icon: CheckCircle2, label: 'Sudah Lunas', value: `${summary.lunas} Order`, sub: `${summary.countOrders - summary.lunas} belum lunas`, color: '#f59e0b' },
                ].map(item => (
                    <Panel key={item.label}>
                        <div style={{ padding: '18px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: `${item.color}12`, border: `1px solid ${item.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <item.icon size={15} color={item.color} />
                                </div>
                                <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{item.label}</span>
                            </div>
                            <div style={{ fontSize: '22px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.3px' }}>{item.value}</div>
                            <div style={{ fontSize: '11px', color: item.color, fontWeight: 700, marginTop: '4px' }}>{item.sub}</div>
                        </div>
                    </Panel>
                ))}
            </div>

            {/* ── Tabel Per Pesanan ── */}
            <Panel>
                <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <DollarSign size={15} color="#10b981" />
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Rincian Pembayaran per Pesanan</span>
                    <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, color: '#94a3b8' }}>{orders.length} pesanan</span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '900px' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                {[
                                    { label: 'Pesanan', align: 'left' },
                                    { label: 'Pelanggan & Proyek', align: 'left' },
                                    { label: 'Metode', align: 'center' },
                                    { label: 'Total Order', align: 'right' },
                                    { label: 'DP / Tunai', align: 'right' },
                                    { label: 'Pelunasan', align: 'right' },
                                    { label: 'Total Masuk', align: 'right' },
                                    { label: 'Sisa Piutang', align: 'right' },
                                    { label: 'Status', align: 'center' },
                                ].map(h => (
                                    <th key={h.label} style={{ padding: '12px 14px', textAlign: h.align, fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>
                                        {h.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {orders.length === 0 && (
                                <tr><td colSpan="8" style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>Tidak ada data untuk periode ini.</td></tr>
                            )}
                            {orders.map(row => {
                                const isCash = row.payment_method === 'tunai';
                                const sisa = parseFloat(row.sisa_piutang || 0);
                                const hasPiutang = sisa > 0.5;

                                return (
                                    <tr key={row.order_id}
                                        style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>

                                        {/* No. Pesanan + Tanggal */}
                                        <td style={{ padding: '14px 14px', whiteSpace: 'nowrap' }}>
                                            <div style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>
                                                {row.order_id}
                                            </div>
                                            <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>{formatTanggal(row.order_date)}</div>
                                        </td>

                                        {/* Pelanggan */}
                                        <td style={{ padding: '14px 14px' }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{row.customer_name}</div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.project_name}</div>
                                        </td>

                                        {/* Metode */}
                                        <td style={{ padding: '14px 14px', textAlign: 'center' }}>
                                            {(() => {
                                                if (row.payment_method === 'tunai') return (
                                                    <span style={{ fontSize: '10px', fontWeight: 800, background: '#f0fdf4', border: '1px solid #86efac', color: '#16a34a', borderRadius: '100px', padding: '3px 9px' }}>CASH</span>
                                                );
                                                if (row.payment_method === 'tempo') return (
                                                    <span style={{ fontSize: '10px', fontWeight: 800, background: '#faf5ff', border: '1px solid #d8b4fe', color: '#7c3aed', borderRadius: '100px', padding: '3px 9px' }}>TEMPO</span>
                                                );
                                                return (
                                                    <span style={{ fontSize: '10px', fontWeight: 800, background: '#eff6ff', border: '1px solid #93c5fd', color: '#2563eb', borderRadius: '100px', padding: '3px 9px' }}>TERMIN</span>
                                                );
                                            })()}
                                        </td>

                                        {/* Total Pesanan */}
                                        <td style={{ padding: '14px 14px', textAlign: 'right', fontSize: '13px', fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>
                                            {formatRupiah(row.total_price)}
                                        </td>

                                        {/* Kolom DP / Tunai */}
                                        <td style={{ padding: '14px 14px', textAlign: 'right' }}>
                                            {(() => {
                                                const amt = isCash ? row.cash_tagihan : row.dp_tagihan;
                                                const isPaid = isCash ? (row.cash_status === 'disetujui') : (row.dp_status === 'disetujui');
                                                return (
                                                    <div style={{ fontSize: '13px', fontWeight: 700, color: isPaid ? '#10b981' : '#94a3b8' }}>
                                                        {formatRupiah(amt)}
                                                        <div style={{ fontSize: '9px', fontWeight: 800, marginTop: '2px', opacity: 0.8 }}>
                                                            {isPaid ? '✓ LUNAS' : '● PENDING'}
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                        </td>

                                        {/* Kolom Pelunasan */}
                                        <td style={{ padding: '14px 14px', textAlign: 'right' }}>
                                            {!isCash ? (
                                                <div style={{ fontSize: '13px', fontWeight: 700, color: row.pelunasan_status === 'disetujui' ? '#10b981' : '#94a3b8' }}>
                                                    {formatRupiah(row.pelunasan_tagihan)}
                                                    <div style={{ fontSize: '9px', fontWeight: 800, marginTop: '2px', opacity: 0.8 }}>
                                                        {row.pelunasan_status === 'disetujui' ? '✓ LUNAS' : '● PENDING'}
                                                    </div>
                                                </div>
                                            ) : <span style={{ color: '#e2e8f0' }}>—</span>}
                                        </td>

                                        {/* Total Masuk */}
                                        <td style={{ padding: '14px 14px', textAlign: 'right', fontSize: '14px', fontWeight: 900, color: '#0f172a', whiteSpace: 'nowrap' }}>
                                            {formatRupiah(row.total_terbayar)}
                                        </td>

                                        {/* Sisa Piutang */}
                                        <td style={{ padding: '14px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                            {hasPiutang ? (
                                                <span style={{ fontSize: '13px', fontWeight: 800, color: '#dc2626' }}>{formatRupiah(sisa)}</span>
                                            ) : (
                                                <span style={{ fontSize: '10px', fontWeight: 900, color: '#10b981', background: '#f0fdf4', padding: '2px 8px', borderRadius: '4px' }}>LUNAS</span>
                                            )}
                                        </td>

                                        {/* Status Akhir */}
                                        <td style={{ padding: '14px 14px', textAlign: 'center' }}>
                                            <StatusBadge status={row.order_status} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </Panel>
        </div>
    );
}
