import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { Calendar, Clock, CheckCircle2, Package, AlertTriangle, Search, RefreshCw } from 'lucide-react';
import Swal from 'sweetalert2';
import TableFilter, { applyFilters } from '../../components/common/TableFilter';

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
        >{children}</div>
    );
}

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

export default function ProductionIncoming() {
    const [orders, setOrders]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch]   = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo]     = useState('');

    useEffect(() => { fetchOrders(); }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get('/pesanan');
            // Tampilkan pesanan yang sudah masuk antrian tapi BELUM dikonfirmasi produksi
            // Status alur: antrian_produksi (menunggu konfirmasi produksi)
            setOrders(res.data.filter(o => o.status === 'antrian_produksi'));
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const confirmToQueue = async (orderId, namaProyek) => {
        const res = await Swal.fire({
            title: 'Konfirmasi Masuk Antrean',
            html: `
                <div style="text-align:left;padding:0 4px">
                    <p style="font-size:13px;color:#475569;margin-bottom:12px">Konfirmasi pesanan <b>${namaProyek}</b> siap mulai proses batching?</p>
                    <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px;font-size:12px;color:#92400e;">
                        ⚡ Stok material akan dipotong otomatis saat proses batching dimulai di halaman <b>Proses Produksi</b>.
                    </div>
                </div>
            `,
            showCancelButton: true,
            confirmButtonColor: '#f59e0b',
            confirmButtonText: 'Ya, Konfirmasi ke Antrean',
            cancelButtonText: 'Batal',
        });
        if (!res.isConfirmed) return;
        try {
            Swal.fire({ title: 'Memproses...', didOpen: () => Swal.showLoading() });
            await api.put(`/pesanan/${orderId}/antrian`, {});
            Swal.fire({ icon: 'success', title: 'Berhasil!', text: `Pesanan ${namaProyek} sudah terkonfirmasi. Proses batching bisa dimulai di halaman Proses Produksi.`, timer: 2500, showConfirmButton: false });
            fetchOrders();
        } catch (err) {
            Swal.fire('Gagal', err.response?.data?.message || 'Gagal mengonfirmasi', 'error');
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat pesanan masuk...</span>
        </div>
    );

    const filteredOrders = applyFilters(orders, {
        search, searchKeys: ['id', 'nama_pelanggan', 'nama_proyek'],
        dateFrom, dateTo, dateKey: 'dibuat_pada',
    });

    const grouped = {};
    filteredOrders.forEach(o => {
        const key = o.dibuat_pada
            ? new Date(o.dibuat_pada).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
            : 'Tanggal Belum Ditentukan';
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(o);
    });

    const todayLabel = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Pesanan Masuk</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Konfirmasi jadwal produksi untuk pesanan yang sudah disetujui</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, background: '#0f172a', color: '#f59e0b', borderRadius: '10px', padding: '7px 14px' }}>
                        {orders.length} Pesanan Pending
                    </span>
                    <button onClick={fetchOrders} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                </div>
            </div>

            {/* Info banner */}
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderLeft: '4px solid #f59e0b', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: '1px' }} />
                <p style={{ fontSize: '13px', color: '#92400e', fontWeight: 600, lineHeight: 1.5 }}>
                    Pesanan di sini sudah disetujui & pembayaran DP dikonfirmasi. Konfirmasi jadwal produksi untuk memasukkan ke antrean batching hari ini.
                </p>
            </div>

            {/* Filter */}
            <Panel>
                <div style={{ padding: '14px 20px' }}>
                    <TableFilter
                        searchValue={search} onSearchChange={setSearch}
                        searchPlaceholder="Cari ID, pelanggan, proyek..."
                        dateFrom={dateFrom} onDateFromChange={setDateFrom}
                        dateTo={dateTo} onDateToChange={setDateTo}
                        filters={[]} onReset={() => { setSearch(''); setDateFrom(''); setDateTo(''); }}
                    />
                </div>
            </Panel>

            {/* Grouped Cards */}
            {Object.keys(grouped).length === 0 ? (
                <Panel>
                    <div style={{ padding: '56px', textAlign: 'center' }}>
                        <Package size={44} color="#e2e8f0" style={{ margin: '0 auto 16px' }} />
                        <p style={{ fontSize: '14px', fontWeight: 700, color: '#94a3b8' }}>Tidak ada pesanan menunggu konfirmasi produksi</p>
                    </div>
                </Panel>
            ) : (
                Object.entries(grouped).map(([dateLabel, dateOrders]) => {
                    const isToday = dateLabel === todayLabel;
                    return (
                        <Panel key={dateLabel} style={{ borderLeft: isToday ? '3px solid #f59e0b' : undefined }}>
                            {/* Section header */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px 22px', borderBottom: '1px solid #f1f5f9', background: '#fafafa' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: isToday ? 'rgba(245,158,11,0.12)' : '#f1f5f9', border: `1px solid ${isToday ? 'rgba(245,158,11,0.3)' : '#e2e8f0'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Calendar size={15} color={isToday ? '#d97706' : '#94a3b8'} />
                                </div>
                                <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{dateLabel}</span>
                                {isToday && <span style={{ fontSize: '11px', fontWeight: 800, background: '#f59e0b', color: '#0f172a', borderRadius: '100px', padding: '2px 10px' }}>Hari Ini</span>}
                                <span style={{ marginLeft: 'auto', fontSize: '12px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '100px', padding: '2px 10px' }}>{dateOrders.length} pesanan</span>
                            </div>

                            {/* Orders */}
                            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {dateOrders.map(order => (
                                    <div key={order.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 18px', border: '1px solid #e2e8f0', borderRadius: '12px', transition: 'all 0.2s', flexWrap: 'wrap' }}
                                        onMouseEnter={e => { e.currentTarget.style.background = '#fffbeb'; e.currentTarget.style.borderColor = '#fde68a'; }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#e2e8f0'; }}>

                                        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', alignItems: 'center', minWidth: '0' }}>
                                            <div>
                                                <div style={{ fontFamily: 'monospace', fontSize: '11px', color: '#94a3b8', marginBottom: '3px' }}>{order.id}</div>
                                                <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_pelanggan}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px' }}>Proyek</div>
                                                <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_proyek}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px' }}>Mutu</div>
                                                <span style={{ fontSize: '12px', fontWeight: 800, background: '#fffbeb', border: '1px solid #fde68a', color: '#d97706', borderRadius: '6px', padding: '2px 8px' }}>{order.kode_mutu}</span>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px' }}>Volume</div>
                                                <div style={{ fontSize: '18px', fontWeight: 900, color: '#f59e0b', lineHeight: 1 }}>{order.volume_m3} <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>m³</span></div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '3px' }}>Tgl Dibuat</div>
                                                <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>
                                                    {order.dibuat_pada ? new Date(order.dibuat_pada).toLocaleDateString('id-ID') : '—'}
                                                </div>
                                            </div>
                                        </div>

                                        <button onClick={() => confirmToQueue(order.id, order.nama_proyek)}
                                            style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: 'linear-gradient(135deg,#0f172a,#1a2744)', border: 'none', borderRadius: '10px', padding: '10px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#f59e0b', boxShadow: '0 4px 12px rgba(15,23,42,0.2)', transition: 'all 0.2s', whiteSpace: 'nowrap', flexShrink: 0 }}
                                            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                                            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                            <CheckCircle2 size={13} /> Konfirmasi ke Antrean
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </Panel>
                    );
                })
            )}
        </div>
    );
}
