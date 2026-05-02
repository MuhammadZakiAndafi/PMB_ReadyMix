import React, { useState, useEffect } from 'react';
import api, { getFileUrl } from '../../utils/api';
import Swal from 'sweetalert2';
import { Layers, FileText, CheckCircle, Clock, XCircle, Search, Upload } from 'lucide-react';
import { SectionHeader, Card, StatusBadge } from '../../components/SharedUI';

const formatRp = (num) => 'Rp ' + Number(num || 0).toLocaleString('id-ID');

export default function FinanceCollectiveBilling() {
    const [invoices, setInvoices] = useState([]);
    const [availableOrders, setAvailableOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Create form state
    const [selectedOrders, setSelectedOrders] = useState([]);
    const [periode, setPeriode] = useState('');
    const [catatan, setCatatan] = useState('');
    const [creating, setCreating] = useState(false);
    
    const [activeTab, setActiveTab] = useState('list'); // 'list' | 'create'

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [resInv, resOrd] = await Promise.all([
                api.get('/tagihan-kolektif'),
                api.get('/tagihan-kolektif/available-orders')
            ]);
            setInvoices(resInv.data);
            setAvailableOrders(resOrd.data);
        } catch (error) {
            console.error(error);
            Swal.fire('Error', 'Gagal memuat data tagihan kolektif', 'error');
        } finally {
            setLoading(false);
        }
    };

    // Group available orders by Customer & Location for easier selection
    const groupedOrders = availableOrders.reduce((acc, order) => {
        const key = `${order.pelanggan_id}-${order.lokasi_id}`;
        if (!acc[key]) {
            acc[key] = {
                pelanggan_id: order.pelanggan_id,
                nama_pelanggan: order.nama_pelanggan,
                nama_perusahaan: order.nama_perusahaan,
                lokasi_id: order.lokasi_id,
                orders: []
            };
        }
        acc[key].orders.push(order);
        return acc;
    }, {});

    const handleToggleOrder = (order) => {
        // Ensure we only select orders from the same customer and location
        if (selectedOrders.length > 0) {
            const first = selectedOrders[0];
            if (first.pelanggan_id !== order.pelanggan_id || first.lokasi_id !== order.lokasi_id) {
                Swal.fire('Perhatian', 'Hanya bisa menggabungkan order dari Pelanggan dan Proyek (Lokasi) yang sama.', 'warning');
                return;
            }
        }
        
        const exists = selectedOrders.find(o => o.id === order.id);
        if (exists) {
            setSelectedOrders(selectedOrders.filter(o => o.id !== order.id));
        } else {
            setSelectedOrders([...selectedOrders, order]);
        }
    };

    const handleCreateInvoice = async (e) => {
        e.preventDefault();
        if (selectedOrders.length === 0) return Swal.fire('Perhatian', 'Pilih minimal 1 pesanan', 'warning');
        if (!periode) return Swal.fire('Perhatian', 'Periode bulan wajib diisi (Contoh: Agustus 2024)', 'warning');

        setCreating(true);
        try {
            await api.post('/tagihan-kolektif', {
                pelanggan_id: selectedOrders[0].pelanggan_id,
                lokasi_id: selectedOrders[0].lokasi_id,
                periode_bulan: periode,
                pesanan_ids: selectedOrders.map(o => o.id),
                catatan
            });
            Swal.fire('Berhasil', 'Tagihan Kolektif berhasil dibuat', 'success');
            setSelectedOrders([]);
            setPeriode('');
            setCatatan('');
            setActiveTab('list');
            fetchData();
        } catch (error) {
            console.error(error);
            Swal.fire('Gagal', error.response?.data?.message || 'Gagal membuat tagihan kolektif', 'error');
        } finally {
            setCreating(false);
        }
    };

    const handleApprove = async (id) => {
        const { isConfirmed } = await Swal.fire({
            title: 'Setujui Pembayaran?',
            text: 'Tindakan ini akan mengubah status tagihan menjadi Lunas dan semua pesanan di dalamnya menjadi Selesai.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Ya, Setujui',
            confirmButtonColor: '#10b981'
        });

        if (isConfirmed) {
            try {
                await api.put(`/tagihan-kolektif/${id}/approve`);
                Swal.fire('Berhasil', 'Pembayaran disetujui', 'success');
                fetchData();
            } catch (err) {
                Swal.fire('Gagal', err.response?.data?.message || 'Gagal menyetujui', 'error');
            }
        }
    };

    if (loading) return <div style={{ padding: '40px', textAlign: 'center' }}>Memuat data...</div>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.4s ease-out' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', margin: 0 }}>Tagihan Kolektif B2B</h1>
                    <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>Gabungkan beberapa sisa tagihan pesanan dalam 1 faktur</p>
                </div>
                <div style={{ display: 'flex', background: '#e2e8f0', padding: '4px', borderRadius: '12px' }}>
                    <button onClick={() => setActiveTab('list')} style={{ padding: '8px 16px', border: 'none', background: activeTab === 'list' ? '#fff' : 'transparent', color: activeTab === 'list' ? '#0f172a' : '#64748b', fontWeight: 700, borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: activeTab === 'list' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}>
                        Daftar Tagihan
                    </button>
                    <button onClick={() => setActiveTab('create')} style={{ padding: '8px 16px', border: 'none', background: activeTab === 'create' ? '#fff' : 'transparent', color: activeTab === 'create' ? '#0f172a' : '#64748b', fontWeight: 700, borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: activeTab === 'create' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none' }}>
                        + Buat Baru
                    </button>
                </div>
            </div>

            {activeTab === 'create' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '20px' }}>
                    <Card>
                        <SectionHeader icon={Layers} title="Pilih Pesanan untuk Digabung" color="#3b82f6" />
                        <div style={{ padding: '20px' }}>
                            {Object.values(groupedOrders).length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada pesanan yang siap ditagihkan.</div>
                            ) : (
                                Object.values(groupedOrders).map(group => (
                                    <div key={`${group.pelanggan_id}-${group.lokasi_id}`} style={{ marginBottom: '24px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
                                        <div style={{ padding: '12px 16px', background: '#eff6ff', borderBottom: '1px solid #bfdbfe' }}>
                                            <h3 style={{ fontSize: '14px', fontWeight: 800, color: '#1d4ed8', margin: 0 }}>{group.nama_perusahaan || group.nama_pelanggan}</h3>
                                            <p style={{ fontSize: '12px', color: '#3b82f6', margin: '2px 0 0' }}>Proyek: {group.orders[0].nama_proyek}</p>
                                        </div>
                                        <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            {group.orders.map(order => {
                                                const isSelected = selectedOrders.find(o => o.id === order.id);
                                                const sisaTagihan = parseFloat(order.sisa_tagihan || 0);
                                                return (
                                                    <div key={order.id} onClick={() => handleToggleOrder(order)}
                                                        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: isSelected ? '#f0fdf4' : '#fff', border: `1.5px solid ${isSelected ? '#22c55e' : '#e2e8f0'}`, borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s' }}>
                                                        <div style={{ width: '18px', height: '18px', borderRadius: '4px', border: `2px solid ${isSelected ? '#22c55e' : '#cbd5e1'}`, background: isSelected ? '#22c55e' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                            {isSelected && <CheckCircle size={12} color="#fff" />}
                                                        </div>
                                                        <div style={{ flex: 1 }}>
                                                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>Order #{order.id} ({order.volume_m3}m³)</div>
                                                            <div style={{ fontSize: '11px', color: '#64748b' }}>Metode: {order.metode_bayar.toUpperCase()} | Selesai pada: {new Date(order.dibuat_pada).toLocaleDateString()}</div>
                                                        </div>
                                                        <div style={{ textAlign: 'right' }}>
                                                            <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Sisa Tagihan</div>
                                                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{formatRp(sisaTagihan)}</div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </Card>

                    <Card style={{ height: 'fit-content' }}>
                        <SectionHeader icon={FileText} title="Detail Invoice" color="#8b5cf6" />
                        <form onSubmit={handleCreateInvoice} style={{ padding: '20px' }}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>Periode / Keterangan Bulan *</label>
                                <input type="text" value={periode} onChange={e => setPeriode(e.target.value)} placeholder="Contoh: Agustus 2024" required
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '13px', outline: 'none' }} />
                            </div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: '6px', textTransform: 'uppercase' }}>Catatan Internal</label>
                                <textarea value={catatan} onChange={e => setCatatan(e.target.value)} rows="3" placeholder="Opsional..."
                                    style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '13px', outline: 'none', resize: 'vertical' }} />
                            </div>

                            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', marginBottom: '20px' }}>
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', marginBottom: '8px' }}>RINGKASAN TOTAL</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '12px' }}>
                                    <span style={{ color: '#475569' }}>Pesanan Terpilih</span>
                                    <span style={{ fontWeight: 700 }}>{selectedOrders.length} Order</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e2e8f0', fontSize: '14px' }}>
                                    <span style={{ color: '#0f172a', fontWeight: 800 }}>Grand Total</span>
                                    <span style={{ fontWeight: 900, color: '#8b5cf6' }}>
                                        {formatRp(selectedOrders.reduce((acc, o) => acc + parseFloat(o.sisa_tagihan || 0), 0))}
                                    </span>
                                </div>
                            </div>

                            <button type="submit" disabled={creating || selectedOrders.length === 0} style={{ width: '100%', padding: '12px', background: creating || selectedOrders.length === 0 ? '#e2e8f0' : '#8b5cf6', color: creating || selectedOrders.length === 0 ? '#94a3b8' : '#fff', border: 'none', borderRadius: '8px', fontWeight: 800, cursor: creating || selectedOrders.length === 0 ? 'not-allowed' : 'pointer' }}>
                                Buat Invoice Kolektif
                            </button>
                        </form>
                    </Card>
                </div>
            )}

            {activeTab === 'list' && (
                <Card>
                    <SectionHeader icon={FileText} title="Daftar Tagihan Kolektif" color="#10b981" />
                    <div style={{ padding: '0' }}>
                        {invoices.length === 0 ? (
                            <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>Belum ada tagihan kolektif dibuat</div>
                        ) : (
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                    <tr>
                                        {['No Invoice', 'Pelanggan / Proyek', 'Periode', 'Grand Total', 'Status', 'Aksi'].map(h => (
                                            <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoices.map(inv => (
                                        <tr key={inv.nomor_kolektif} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                            <td style={{ padding: '12px 16px', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{inv.nomor_kolektif}</td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <div style={{ fontSize: '13px', fontWeight: 700, color: '#3b82f6' }}>{inv.nama_perusahaan || inv.nama_pelanggan}</div>
                                                <div style={{ fontSize: '11px', color: '#64748b' }}>{inv.nama_lokasi}</div>
                                            </td>
                                            <td style={{ padding: '12px 16px', fontSize: '13px', color: '#475569' }}>{inv.periode_bulan}</td>
                                            <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{formatRp(inv.grand_total)}</td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <StatusBadge status={inv.status} />
                                            </td>
                                            <td style={{ padding: '12px 16px' }}>
                                                <div style={{ display: 'flex', gap: '6px' }}>
                                                    {inv.status === 'review_pembayaran' && (
                                                        <button onClick={() => handleApprove(inv.nomor_kolektif)} style={{ padding: '6px 10px', background: '#10b981', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                                                            Setujui
                                                        </button>
                                                    )}
                                                    {inv.file_bukti_bayar && (
                                                        <a href={getFileUrl(inv.file_bukti_bayar)} target="_blank" rel="noreferrer" style={{ padding: '6px 10px', background: '#eff6ff', color: '#3b82f6', textDecoration: 'none', borderRadius: '6px', fontSize: '11px', fontWeight: 700, display: 'inline-block' }}>
                                                            Bukti
                                                        </a>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </Card>
            )}
        </div>
    );
}
