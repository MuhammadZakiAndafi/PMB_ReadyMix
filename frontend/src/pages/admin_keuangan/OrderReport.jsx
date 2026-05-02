import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { FileText, RefreshCw, DownloadCloud, Package, ChevronDown } from 'lucide-react';
import TableFilter, { applyFilters } from '../../components/common/TableFilter';
import { exportToExcel, formatRupiah, formatTanggal } from '../../utils/exportExcel';

const css = `
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
`;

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

function Stat({ label, value, color = '#f59e0b' }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px 20px', minWidth: '140px', flex: 1 }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>{label}</div>
            <div style={{ fontSize: '20px', fontWeight: 900, color, letterSpacing: '-0.3px' }}>{value}</div>
        </div>
    );
}

export default function OrderReport() {
    const [orders, setOrders]   = useState([]);
    const [loading, setLoading] = useState(true);

    const [search, setSearch]             = useState('');
    const [dateFrom, setDateFrom]         = useState('');
    const [dateTo, setDateTo]             = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterMutu, setFilterMutu]     = useState('');
    const [filterMetode, setFilterMetode] = useState('');

    useEffect(() => { fetchOrders(); }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get('/pesanan');
            setOrders(res.data || []);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const filtered = applyFilters(orders, {
        search, searchKeys: ['id', 'nama_pelanggan', 'nama_proyek', 'kode_mutu'],
        dateFrom, dateTo, dateKey: 'dibuat_pada',
        filters: [
            { key: 'status',      value: filterStatus },
            { key: 'kode_mutu',   value: filterMutu   },
            { key: 'metode_bayar',value: filterMetode  },
        ],
    });

    // Statistik ringkas
    const totalPesanan   = filtered.length;
    const totalVolume    = filtered.reduce((s, o) => s + parseFloat(o.volume_m3 || 0), 0);
    const totalPendapatan = filtered
        .filter(o => o.status === 'selesai')
        .reduce((s, o) => s + parseFloat(o.grand_total || 0), 0);
    const totalSelesai   = filtered.filter(o => o.status === 'selesai').length;

    // Unik mutu untuk filter
    const uniqueMutu = [...new Set(orders.map(o => o.kode_mutu).filter(Boolean))].sort();

    const handleExport = () => {
        const columns = [
            { header: 'ID Pesanan',     key: 'id' },
            { header: 'Tgl Order',      key: 'dibuat_pada', formatter: formatTanggal },
            { header: 'Pelanggan',      key: 'nama_pelanggan' },
            { header: 'Proyek',         key: 'nama_proyek' },
            { header: 'Mutu',           key: 'kode_mutu' },
            { header: 'Volume (m3)',    key: 'volume_m3' },
            { header: 'Metode Bayar',   key: 'metode_bayar', formatter: v => v === 'termin' ? 'Termin' : v === 'tempo' ? 'Tempo' : 'Tunai' },
            { header: 'Harga/m³',       key: 'harga_snapshot_per_m3', formatter: formatRupiah },
            { header: 'Total (DPP)',    key: 'dpp', formatter: v => formatRupiah(v || 0) },
            { header: 'PPN',            key: 'ppn', formatter: v => formatRupiah(v || 0) },
            { header: 'Grand Total',    key: 'grand_total', formatter: v => formatRupiah(v || 0) },
            { header: 'Status',         key: 'status', formatter: v => STATUS_LABEL[v] || v },
            { header: 'Pompa',          key: 'perlu_pompa', formatter: v => v ? 'Ya' : 'Tidak' },
        ];
        exportToExcel(filtered, columns, 'Laporan_Penjualan_PMB', 'Penjualan');
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat laporan penjualan...</span>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Laporan Penjualan</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Rekapitulasi penjualan beton — volume, mutu, harga, dan status operasional</p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={fetchOrders} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={handleExport} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#0f172a', transition: 'all 0.2s' }}>
                        <DownloadCloud size={13} /> Export Excel
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Stat label="Total Order"      value={totalPesanan}   color="#3b82f6" />
                <Stat label="Order Selesai"    value={totalSelesai}   color="#10b981" />
                <Stat label="Total Volume"     value={`${totalVolume.toLocaleString('id-ID')} m3`} color="#8b5cf6" />
                <Stat label="Omzet Selesai"    value={`Rp ${totalPendapatan.toLocaleString('id-ID')}`} color="#f59e0b" />
            </div>

            {/* Filter */}
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '16px 22px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
                <TableFilter
                    searchValue={search} onSearchChange={setSearch}
                    searchPlaceholder="Cari ID, pelanggan, proyek, mutu..."
                    dateFrom={dateFrom} onDateFromChange={setDateFrom}
                    dateTo={dateTo}     onDateToChange={setDateTo}
                    filters={[
                        { key: 'status', label: 'Status', value: filterStatus, onChange: setFilterStatus,
                          options: Object.entries(STATUS_LABEL).map(([k, v]) => ({ value: k, label: v.replace(/^[^\s]+\s/, '') }))
                        },
                        { key: 'kode_mutu', label: 'Mutu', value: filterMutu, onChange: setFilterMutu,
                          options: uniqueMutu.map(m => ({ value: m, label: m }))
                        },
                        { key: 'metode_bayar', label: 'Metode', value: filterMetode, onChange: setFilterMetode,
                          options: [{ value: 'tunai', label: 'Tunai' }, { value: 'termin', label: 'Termin' }]
                        },
                    ]}
                    onReset={() => { setSearch(''); setDateFrom(''); setDateTo(''); setFilterStatus(''); setFilterMutu(''); setFilterMetode(''); }}
                />
            </div>

            {/* Table */}
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
                <div style={{ padding: '18px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <FileText size={16} color="#3b82f6" />
                    </div>
                    <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Detail Pesanan</span>
                    <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', borderRadius: '100px', padding: '2px 12px' }}>
                        {filtered.length} pesanan
                    </span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1050px' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {['ID', 'Tanggal', 'Pelanggan', 'Mutu & Vol', 'Pompa', 'Metode', 'Harga/m3', 'Total (DPP)', 'PPN', 'Grand Total', 'Status'].map(h => (
                                    <th key={h} style={{ padding: '12px 14px', textAlign: h.includes('Total') || h.includes('Harga') || h.includes('PPN') ? 'right' : 'left', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(order => {
                                const dpp = parseFloat(order.dpp || 0);
                                const ppn = parseFloat(order.ppn || 0);
                                const grandTotal = parseFloat(order.grand_total || (dpp + ppn));
                                return (
                                    <tr key={order.id} style={{ borderBottom: '1px solid #f1f5f9' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, color: '#94a3b8', whiteSpace: 'nowrap' }}>{order.id}</td>
                                        <td style={{ padding: '12px 14px', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>{new Date(order.dibuat_pada).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</td>
                                        <td style={{ padding: '12px 14px' }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>{order.nama_pelanggan || '-'}</div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_proyek}</div>
                                        </td>
                                        <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#475569' }}>{order.kode_mutu}</div>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#8b5cf6' }}>{order.volume_m3} m3</div>
                                        </td>
                                        <td style={{ padding: '12px 14px', textAlign: 'center', fontSize: '10px', fontWeight: 800, color: order.perlu_pompa ? '#3b82f6' : '#cbd5e1' }}>{order.perlu_pompa ? 'POMPA' : '—'}</td>
                                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                                            {(() => {
                                                if (order.metode_bayar === 'tunai') return (
                                                    <span style={{ fontSize: '10px', fontWeight: 800, background: '#f0fdf4', border: '1px solid #86efac', color: '#16a34a', borderRadius: '100px', padding: '3px 9px' }}>CASH</span>
                                                );
                                                if (order.metode_bayar === 'tempo') return (
                                                    <span style={{ fontSize: '10px', fontWeight: 800, background: '#faf5ff', border: '1px solid #d8b4fe', color: '#7c3aed', borderRadius: '100px', padding: '3px 9px' }}>TEMPO</span>
                                                );
                                                return (
                                                    <span style={{ fontSize: '10px', fontWeight: 800, background: '#eff6ff', border: '1px solid #93c5fd', color: '#2563eb', borderRadius: '100px', padding: '3px 9px' }}>TERMIN</span>
                                                );
                                            })()}
                                        </td>
                                        <td style={{ padding: '12px 14px', textAlign: 'right', fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Rp {parseFloat(order.harga_snapshot_per_m3 || 0).toLocaleString('id-ID')}</td>
                                        <td style={{ padding: '12px 14px', textAlign: 'right', fontSize: '13px', fontWeight: 600, color: '#475569' }}>Rp {dpp.toLocaleString('id-ID')}</td>
                                        <td style={{ padding: '12px 14px', textAlign: 'right', fontSize: '13px', fontWeight: 600, color: '#ef4444' }}>Rp {ppn.toLocaleString('id-ID')}</td>
                                        <td style={{ padding: '12px 14px', textAlign: 'right', fontSize: '14px', fontWeight: 900, color: '#16a34a' }}>Rp {grandTotal.toLocaleString('id-ID')}</td>
                                        <td style={{ padding: '12px 14px', textAlign: 'center' }}><StatusBadge status={order.status} /></td>
                                    </tr>
                                );
                            })}
                            {filtered.length === 0 && (
                                <tr><td colSpan="11" style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>
                                    <Package size={32} style={{ display: 'block', margin: '0 auto 12px', color: '#cbd5e1' }} />
                                    Tidak ada pesanan yang cocok dengan filter.
                                </td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
