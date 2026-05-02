import React, { useEffect, useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Layers, CheckCircle2, XCircle, Eye, Download, Search, RefreshCw, FileText } from 'lucide-react';
import api from '../../utils/api';
import Swal from 'sweetalert2';
import TableFilter, { applyFilters } from '../../components/common/TableFilter';
import { exportToExcel, formatRupiah, formatTanggal } from '../../utils/exportExcel';
import { handleViewDocument } from '../../utils/documentUtils';
import { AuthContext } from '../../context/AuthContext';
import { getFileUrl } from '../../utils/api';

const STATUS_MAP = {
    menunggu_survei:             { label: 'Survei',            bg: '#f5f3ff', border: '#c4b5fd', text: '#7c3aed' },
    menunggu_pembayaran:         { label: 'Menunggu Bayar',   bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
    review_pembayaran:           { label: 'Verifikasi Bayar', bg: '#eff6ff', border: '#93c5fd', text: '#2563eb' },
    antrian_produksi:            { label: 'Antrean',          bg: '#fff7ed', border: '#fdba74', text: '#ea580c' },
    sedang_produksi:             { label: 'Produksi',         bg: '#eff6ff', border: '#93c5fd', text: '#2563eb' },
    sedang_kirim:                { label: 'Dikirim',          bg: '#ecfdf5', border: '#6ee7b7', text: '#059669' },
    menunggu_pelunasan:          { label: 'Pelunasan',        bg: '#fff1f2', border: '#fda4af', text: '#e11d48' },
    review_pelunasan:            { label: 'Verif. Pelunasan', bg: '#eff6ff', border: '#93c5fd', text: '#2563eb' },
    menunggu_konfirmasi_selesai: { label: 'Konfirm. Selesai', bg: '#f0fdf4', border: '#6ee7b7', text: '#059669' },
    selesai:                     { label: 'Selesai',          bg: '#f0fdf4', border: '#86efac', text: '#16a34a' },
    dibatalkan:                  { label: 'Batal',            bg: '#f8fafc', border: '#e2e8f0', text: '#94a3b8' },
};

function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || { label: (status||'').replace(/_/g,' '), bg: '#f8fafc', border: '#e2e8f0', text: '#64748b' };
    return (
        <span style={{ fontSize:'11px', fontWeight:700, background:s.bg, border:`1px solid ${s.border}`, color:s.text, borderRadius:'100px', padding:'3px 10px', whiteSpace:'nowrap' }}>
            {s.label}
        </span>
    );
}

function Panel({ children, style={} }) {
    return (
        <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:'18px', boxShadow:'0 2px 10px rgba(0,0,0,0.05)', overflow:'hidden', transition:'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow='0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor='rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow='0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor='#e2e8f0'; }}>
            {children}
        </div>
    );
}

function PanelHeader({ title, iconColor='#f59e0b', children }) {
    return (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 22px', borderBottom:'1px solid #f1f5f9', gap:'12px' }}>
            <span style={{ fontSize:'15px', fontWeight:800, color:'#0f172a' }}>{title}</span>
            {children}
        </div>
    );
}

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

export default function FinancialVerification() {
    const { user } = useContext(AuthContext);
    const [orders, setOrders]   = useState([]);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [collectivePending, setCollectivePending] = useState(0);

    const [search, setSearch]             = useState('');
    const [dateFrom, setDateFrom]         = useState('');
    const [dateTo, setDateTo]             = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterPayMethod, setFilterPayMethod] = useState('');
    
    const navigate = useNavigate();

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [resOrders, resPayments, resColl] = await Promise.all([
                api.get('/pesanan'), 
                api.get('/pembayaran'),
                api.get('/tagihan-kolektif')
            ]);
            setOrders(resOrders.data || []);
            setPayments(resPayments.data || []);
            setCollectivePending(resColl.data.filter(t => t.status === 'review_pembayaran').length);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const approvePayment = async (paymentId) => {
        const result = await Swal.fire({
            title: 'Setujui Pembayaran?',
            text: 'Invoice akan diterbitkan otomatis setelah disetujui.',
            icon: 'question', showCancelButton: true,
            confirmButtonColor: '#10b981', confirmButtonText: 'Ya, Setujui & Terbitkan Invoice',
        });
        if (!result.isConfirmed) return;
        try {
            await api.put(`/pembayaran/${paymentId}/setujui`);
            fetchData();
            Swal.fire('Berhasil!', 'Pembayaran disetujui, Invoice telah terbit.', 'success');
        } catch { Swal.fire('Gagal', 'Sistem gagal menyetujui pembayaran', 'error'); }
    };

    const rejectPayment = async (paymentId) => {
        const { value: reason } = await Swal.fire({
            title: 'Tolak Pembayaran', input: 'textarea',
            inputPlaceholder: 'Contoh: Nominal tidak sesuai, bukti buram...',
            showCancelButton: true, confirmButtonColor: '#dc2626',
            confirmButtonText: 'Tolak', cancelButtonText: 'Batal',
            inputValidator: v => !v?.trim() ? 'Alasan wajib diisi!' : undefined,
        });
        if (!reason) return;
        try {
            await api.put(`/pembayaran/${paymentId}/tolak`, { catatan: reason });
            fetchData();
            Swal.fire('Ditolak', 'Pembayaran ditolak. Customer diminta upload ulang.', 'info');
        } catch (err) { Swal.fire('Gagal', err.response?.data?.message || 'Gagal menolak', 'error'); }
    };

    const konfirmasiSelesai = async (pesananId, namaProyek, namaPelanggan, metodeBayar) => {
        const result = await Swal.fire({
            title: 'Konfirmasi Pesanan Selesai?',
            html: `<p style="font-size:13px;color:#475569">Pesanan <strong>${pesananId}</strong> — ${namaProyek} (${namaPelanggan})</p>
                   <p style="font-size:12px;color:#64748b;margin-top:8px">Skema: <strong>${metodeBayar === 'termin' ? 'Termin' : 'Tunai'}</strong></p>
                   <p style="font-size:13px;color:#475569;margin-top:6px">Pesanan akan ditandai <strong>SELESAI</strong> dan tidak bisa diubah kembali.</p>`,
            icon: 'question', showCancelButton: true,
            confirmButtonColor: '#10b981', confirmButtonText: 'Ya, Selesaikan',
            cancelButtonText: 'Batal',
        });
        if (!result.isConfirmed) return;
        try {
            await api.put(`/pembayaran/konfirmasi-selesai/${pesananId}`);
            fetchData();
            Swal.fire('Pesanan Selesai!', 'Pesanan berhasil dikonfirmasi selesai.', 'success');
        } catch (err) { Swal.fire('Gagal', err.response?.data?.message || 'Gagal konfirmasi', 'error'); }
    };

    const showDocumentInModal = (docUrl, title) => {
        const fileUrl   = getFileUrl(docUrl);
        const extension = fileUrl.split('.').pop().toLowerCase();
        if (['jpg','jpeg','png','gif','webp'].includes(extension)) {
            Swal.fire({ title, imageUrl: fileUrl, imageAlt: 'Bukti', width: 600, confirmButtonText: 'Tutup', confirmButtonColor: '#f59e0b' });
        } else {
            Swal.fire({ title, html: `<iframe src="${fileUrl}" width="100%" height="400px" style="border:none;"></iframe>`, width: 800, confirmButtonText: 'Tutup', confirmButtonColor: '#f59e0b' });
        }
    };

    // Perbaiki logika pendeteksian: ambil semua yang butuh aksi keuangan
    const pendingPayments   = payments.filter(p => p.status === 'menunggu_review');
    const pendingKonfirmasi = orders.filter(o => o.status === 'menunggu_konfirmasi_selesai');
    const hasAnyReview      = orders.some(o => o.status === 'review_pembayaran' || o.status === 'review_pelunasan');
    
    // EXCLUDE orders that are already in a collective bill for individual verification
    const individualOrders = orders.filter(o => !o.nomor_kolektif);

    const filteredOrders    = applyFilters(individualOrders, {
        search, searchKeys: ['id', 'nama_pelanggan', 'nama_proyek'],
        dateFrom, dateTo, dateKey: 'dibuat_pada',
        filters: [{ key: 'status', value: filterStatus }, { key: 'metode_bayar', value: filterPayMethod }],
    });

    const handleExport = () => {
        const columns = [
            { header: 'ID Pesanan', key: 'id' },
            { header: 'Tanggal', key: 'dibuat_pada', formatter: formatTanggal },
            { header: 'Pelanggan', key: 'nama_pelanggan' },
            { header: 'Skema', key: 'metode_bayar', formatter: v => v === 'termin' ? 'Termin' : v === 'tempo' ? 'Tempo' : 'Tunai' },
            { header: 'Status', key: 'status', formatter: v => v.replace(/_/g,' ').toUpperCase() },
            { header: 'Total Harga', key: 'grand_total', formatter: v => formatRupiah(v || 0) },
        ];
        exportToExcel(filteredOrders, columns, 'Riwayat_Keuangan_Pesanan', 'Keuangan');
    };

    if (loading) return (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'300px', gap:'12px' }}>
            <style>{css}</style>
            <div style={{ width:'30px', height:'30px', borderRadius:'50%', border:'3px solid #e2e8f0', borderTopColor:'#f59e0b', animation:'spin 0.8s linear infinite' }} />
            <span style={{ fontSize:'13px', fontWeight:700, color:'#94a3b8' }}>Memuat data keuangan...</span>
        </div>
    );

    return (
        <div style={{ display:'flex', flexDirection:'column', gap:'20px', animation:'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Alert for Collective Billing */}
            {collectivePending > 0 && (
                <div style={{ background:'linear-gradient(135deg, #eff6ff, #dbeafe)', border:'1px solid #bfdbfe', borderRadius:'14px', padding:'16px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:'12px', boxShadow:'0 4px 12px rgba(59,130,246,0.1)', marginBottom:'20px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
                        <div style={{ background:'#3b82f6', borderRadius:'10px', padding:'8px', display:'flex' }}>
                            <Layers size={18} color="#fff" />
                        </div>
                        <div>
                            <div style={{ fontSize:'14px', fontWeight:800, color:'#1e40af' }}>{collectivePending} Tagihan Kolektif B2B Perlu Verifikasi</div>
                            <div style={{ fontSize:'12px', color:'#3b82f6' }}>Ada bukti pembayaran gabungan yang diunggah oleh pelanggan B2B.</div>
                        </div>
                    </div>
                    <button onClick={() => navigate('/staff/finance/collective')}
                        style={{ background:'#3b82f6', color:'#fff', border:'none', borderRadius:'10px', padding:'10px 20px', fontSize:'12px', fontWeight:800, cursor:'pointer', boxShadow:'0 4px 12px rgba(59,130,246,0.3)', transition:'all 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.transform='translateY(-1px)'}
                        onMouseLeave={e => e.currentTarget.style.transform='translateY(0)'}>
                        Buka Tagihan Kolektif
                    </button>
                </div>
            )}

            {/* Page header */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'12px' }}>
                <div>
                    <h1 style={{ fontSize:'26px', fontWeight:900, color:'#0f172a', letterSpacing:'-0.5px', marginBottom:'4px' }}>Verifikasi Pembayaran</h1>
                    <p style={{ fontSize:'13px', color:'#64748b' }}>Tinjau, konfirmasi pembayaran, dan finalisasi pesanan</p>
                </div>
                <button onClick={fetchData}
                    style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:'10px', padding:'8px 16px', cursor:'pointer', fontSize:'12px', fontWeight:700, color:'#475569' }}>
                    Refresh
                </button>
            </div>

            {/* Pending Payments */}
            {pendingPayments.length > 0 && (
                <Panel>
                    <PanelHeader title={`Bukti Pembayaran Menunggu Verifikasi (${pendingPayments.length})`}>
                        <span style={{ fontSize:'12px', fontWeight:700, color:'#ef4444', background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:'100px', padding:'3px 12px' }}>
                            Perlu Tindakan
                        </span>
                    </PanelHeader>
                    <div style={{ padding:'20px', display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(300px, 1fr))', gap:'16px' }}>
                        {pendingPayments.map(payment => {
                            const typeMap = {
                                dp:        { label: 'Bukti DP',        bg: '#fffbeb', border: '#fcd34d', text: '#d97706' },
                                pelunasan: { label: 'Bukti Pelunasan', bg: '#fff1f2', border: '#fda4af', text: '#e11d48' },
                                tunai:     { label: 'Bukti Tunai',     bg: '#eff6ff', border: '#93c5fd', text: '#2563eb' },
                            };
                            const t = typeMap[payment.jenis] || typeMap.dp;
                            const dpp = parseFloat(payment.dpp || 0);
                            const ppn = parseFloat(payment.ppn || 0);
                            const grandTotal = parseFloat(payment.grand_total || (dpp + ppn));
                            const dpVal = parseFloat(payment.dp_jumlah || 0);
                            const expectation = payment.jenis === 'dp' ? dpVal : (payment.jenis === 'tunai' ? grandTotal : grandTotal - dpVal);

                            return (
                                <div key={payment.nomor_kwitansi} style={{ border:'1px solid #e2e8f0', borderRadius:'14px', overflow:'hidden', transition:'all 0.25s' }}
                                    onMouseEnter={e => { e.currentTarget.style.borderColor='rgba(245,158,11,0.4)'; e.currentTarget.style.boxShadow='0 6px 20px rgba(0,0,0,0.08)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.borderColor='#e2e8f0'; e.currentTarget.style.boxShadow='none'; }}>
                                    <div style={{ padding:'14px 18px', background:'#f8fafc', borderBottom:'1px solid #f1f5f9', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                                        <span style={{ fontFamily:'monospace', fontSize:'11px', fontWeight:700, color:'#94a3b8' }}>#{payment.pesanan_id}</span>
                                        <span style={{ fontSize:'11px', fontWeight:700, background:t.bg, border:`1px solid ${t.border}`, color:t.text, borderRadius:'100px', padding:'3px 10px' }}>{t.label}</span>
                                    </div>
                                    <div style={{ padding:'16px 18px' }}>
                                        <h3 style={{ fontSize:'15px', fontWeight:800, color:'#0f172a', marginBottom:'4px' }}>{payment.nama_pelanggan}</h3>
                                        <p style={{ fontSize:'12px', color:'#64748b', marginBottom:'14px' }}>{payment.nama_proyek}</p>

                                        <div style={{ background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:'10px', overflow:'hidden', marginBottom:'14px' }}>
                                            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 14px', borderBottom:'1px solid #f1f5f9' }}>
                                                <span style={{ fontSize:'11px', fontWeight:700, color:'#94a3b8', textTransform:'uppercase' }}>Tagihan Sistem</span>
                                                <span style={{ fontSize:'14px', fontWeight:800, color:'#0f172a' }}>Rp {parseFloat(expectation).toLocaleString('id-ID')}</span>
                                            </div>
                                            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 14px', background:'#f0fdf4' }}>
                                                <span style={{ fontSize:'11px', fontWeight:700, color:'#94a3b8', textTransform:'uppercase' }}>Transfer Customer</span>
                                                <span style={{ fontSize:'16px', fontWeight:900, color:'#16a34a' }}>Rp {parseFloat(payment.jumlah).toLocaleString('id-ID')}</span>
                                            </div>
                                        </div>

                                        <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                                            <button onClick={() => showDocumentInModal(payment.file_bukti, `Bukti ${t.label}`)}
                                                style={{ padding:'9px', background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:'9px', fontSize:'12px', fontWeight:700, color:'#475569', cursor:'pointer', transition:'all 0.2s' }}
                                                onMouseEnter={e => { e.currentTarget.style.borderColor='#f59e0b'; e.currentTarget.style.color='#d97706'; }}
                                                onMouseLeave={e => { e.currentTarget.style.borderColor='#e2e8f0'; e.currentTarget.style.color='#475569'; }}>
                                                Lihat Bukti Transfer
                                            </button>
                                            <div style={{ display:'flex', gap:'8px' }}>
                                                <button onClick={() => rejectPayment(payment.nomor_kwitansi)}
                                                    style={{ flex:1, padding:'9px', background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:'9px', fontSize:'12px', fontWeight:700, color:'#dc2626', cursor:'pointer' }}
                                                    onMouseEnter={e => e.currentTarget.style.background='#fee2e2'}
                                                    onMouseLeave={e => e.currentTarget.style.background='#fef2f2'}>
                                                    Tolak
                                                </button>
                                                <button onClick={() => approvePayment(payment.nomor_kwitansi)}
                                                    style={{ flex:1, padding:'9px', background:'linear-gradient(135deg,#10b981,#059669)', border:'none', borderRadius:'9px', fontSize:'12px', fontWeight:700, color:'#fff', cursor:'pointer', boxShadow:'0 4px 14px rgba(16,185,129,0.25)', transition:'all 0.2s' }}
                                                    onMouseEnter={e => e.currentTarget.style.transform='translateY(-1px)'}
                                                    onMouseLeave={e => e.currentTarget.style.transform='translateY(0)'}>
                                                    Approve
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Panel>
            )}

            {/* No pending action */}
            {pendingPayments.length === 0 && pendingKonfirmasi.length === 0 && !hasAnyReview && collectivePending === 0 && (
                <div style={{ background:'#f0fdf4', border:'1px solid #86efac', borderRadius:'14px', padding:'20px 24px', animation: 'fadeUp 0.3s ease-out' }}>
                    <div style={{ fontSize:'14px', fontWeight:800, color:'#166534', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CheckCircle2 size={18} /> Semua Bersih!
                    </div>
                    <div style={{ fontSize:'12px', color:'#4ade80', marginTop: '4px' }}>Tidak ada tugas verifikasi atau konfirmasi yang menunggu saat ini.</div>
                </div>
            )}

            {/* Riwayat + Konfirmasi Selesai */}
            <Panel>
                <PanelHeader title="Riwayat & Finalisasi Pesanan">
                    <button onClick={handleExport}
                        style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:'10px', padding:'7px 14px', cursor:'pointer', fontSize:'12px', fontWeight:700, color:'#475569' }}>
                        Export Excel
                    </button>
                </PanelHeader>

                <div style={{ padding:'16px 22px' }}>
                    <TableFilter
                        searchValue={search} onSearchChange={setSearch}
                        searchPlaceholder="Cari ID pesanan, pelanggan..."
                        dateFrom={dateFrom} onDateFromChange={setDateFrom}
                        dateTo={dateTo} onDateToChange={setDateTo}
                        filters={[
                            { key:'status', label:'Status', value:filterStatus, onChange:setFilterStatus,
                              options:[
                                { value:'menunggu_konfirmasi_selesai', label:'Menunggu Konfirmasi Selesai' },
                                { value:'menunggu_pembayaran',         label:'Menunggu Bayar' },
                                { value:'review_pembayaran',           label:'Review Bayar' },
                                { value:'sedang_produksi',             label:'Produksi' },
                                { value:'sedang_kirim',                label:'Pengiriman' },
                                { value:'menunggu_pelunasan',          label:'Menunggu Pelunasan' },
                                { value:'review_pelunasan',            label:'Review Pelunasan' },
                                { value:'selesai',                     label:'Selesai' },
                              ]},
                        ]}
                        onReset={() => { setSearch(''); setDateFrom(''); setDateTo(''); setFilterStatus(''); setFilterPayMethod(''); }}
                    />
                </div>

                <div style={{ overflowX:'auto' }}>
                    <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'950px' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {['ID', 'Tanggal', 'Pelanggan', 'Metode', 'Total Harga', 'Status', 'Aksi'].map(h => (
                                    <th key={h} style={{ padding: '12px 16px', textAlign: h === 'Aksi' ? 'right' : h === 'Total Harga' ? 'right' : 'left', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredOrders.map(order => {
                                const isKonfirmasi = order.status === 'menunggu_konfirmasi_selesai';
                                return (
                                    <tr key={order.id} style={{ borderBottom: '1px solid #f1f5f9', background: isKonfirmasi ? 'rgba(16,185,129,0.03)' : 'transparent', transition: 'background 0.15s' }}
                                        onMouseEnter={e => { if (!isKonfirmasi) e.currentTarget.style.background = '#f8fafc'; }}
                                        onMouseLeave={e => { if (!isKonfirmasi) e.currentTarget.style.background = 'transparent'; }}>
                                        <td style={{ padding: '14px 16px', fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, color: '#94a3b8' }}>{order.id}</td>
                                        <td style={{ padding: '14px 16px', fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>{new Date(order.dibuat_pada).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</td>
                                        <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{order.nama_pelanggan}</td>
                                        <td style={{ padding: '14px 16px', textAlign: 'center' }}>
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
                                        <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '14px', fontWeight: 900, color: '#16a34a', whiteSpace: 'nowrap' }}>
                                            Rp {parseFloat(order.grand_total || 0).toLocaleString('id-ID')}
                                        </td>
                                        <td style={{ padding: '14px 16px' }}><StatusBadge status={order.status} /></td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
                                                <button onClick={() => handleViewDocument(order.id, user)}
                                                    style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}
                                                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                                                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#64748b'; }}>
                                                    Dokumen
                                                </button>
                                                {isKonfirmasi && (
                                                    <button onClick={() => konfirmasiSelesai(order.id, order.nama_proyek, order.nama_pelanggan, order.metode_bayar)}
                                                        style={{ background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: '8px', padding: '7px 16px', cursor: 'pointer', fontSize: '11px', fontWeight: 800, color: '#fff', boxShadow: '0 4px 12px rgba(16,185,129,0.35)', transition: 'all 0.2s', whiteSpace: 'nowrap' }}
                                                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 6px 16px rgba(16,185,129,0.45)'; }}
                                                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(16,185,129,0.35)'; }}>
                                                        Konfirmasi Selesai
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filteredOrders.length === 0 && (
                                <tr><td colSpan="7" style={{ padding:'48px', textAlign:'center', color:'#94a3b8', fontSize:'13px', fontWeight:600 }}>Tidak ada data yang cocok.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Panel>
        </div>
    );
}
