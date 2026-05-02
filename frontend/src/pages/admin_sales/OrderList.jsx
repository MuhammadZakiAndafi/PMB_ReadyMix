import React, { useEffect, useState, useContext } from 'react';
import api from '../../utils/api';
import { AuthContext } from '../../context/AuthContext';
import {
    Calendar, User, AlertTriangle, Eye, DownloadCloud,
    Clock, CheckCircle2, Package, UploadCloud, XCircle, ChevronRight, RefreshCw
} from 'lucide-react';
import Swal from 'sweetalert2';
import TableFilter, { applyFilters } from '../../components/common/TableFilter';
import { exportToExcel, formatRupiah, formatTanggal } from '../../utils/exportExcel';
import Modal from '../../components/common/Modal';

// â”€â”€ Status badge â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const statusStyle = (status) => {
    const map = {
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
    const s = map[status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#64748b', label: status?.replace(/_/g,' ') || '-' };
    return (
        <span style={{ fontSize: '11px', fontWeight: 700, background: s.bg, border: `1px solid ${s.border}`, color: s.text, borderRadius: '100px', padding: '3px 10px', whiteSpace: 'nowrap', display: 'inline-block' }}>
            {s.label}
        </span>
    );
};

// â”€â”€ Card wrapper (TrackingPortal style) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function Card({ children, style = {} }) {
    return (
        <div
            style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
        >
            {children}
        </div>
    );
}

// â”€â”€ Section header â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function SectionHeader({ icon: Icon, title, color = '#f59e0b', children }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', padding: '20px 24px', borderBottom: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: `${color}14`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={color} />
                </div>
                <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>{title}</h2>
            </div>
            {children}
        </div>
    );
}

// â”€â”€ Main Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function OrderList() {
    const { user } = useContext(AuthContext);
    const [orders, setOrders]           = useState([]);
    const [loading, setLoading]         = useState(true);
    const [uploadingId, setUploadingId] = useState(null);
    const [timLapangan, setTimLapangan] = useState([]); // untuk dropdown assign survei

    // Filters
    const [search, setSearch]               = useState('');
    const [dateFrom, setDateFrom]           = useState('');
    const [dateTo, setDateTo]               = useState('');
    const [filterStatus, setFilterStatus]   = useState('');
    const [filterPayMethod, setFilterPayMethod] = useState('');

    // Modal States
    const [surveyModal, setSurveyModal] = useState({ show: false, order: null, petugas: '', jadwal: '' });
    const [completionModal, setCompletionModal] = useState({ show: false, order: null, volume: '', jadwalProd: '' });
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        fetchOrders();
        api.get('/superadmin/tim-lapangan')
           .then(res => setTimLapangan(res.data || []))
           .catch(() => {});
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try { const res = await api.get('/pesanan'); setOrders(res.data || []); }
        catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleAssignSurvei = (order) => {
        if (timLapangan.length === 0) {
            return Swal.fire('Info', 'Tidak ada tim lapangan aktif di sistem.', 'info');
        }
        setSurveyModal({ 
            show: true, 
            order, 
            petugas: order.petugas_survei || '', 
            jadwal: order.jadwal_survei ? new Date(order.jadwal_survei).toISOString().slice(0, 16) : '' 
        });
    };

    const submitAssignSurvei = async () => {
        const { order, petugas, jadwal } = surveyModal;
        if (!petugas || !jadwal) return Swal.fire('Perhatian', 'Harap isi petugas dan jadwal.', 'warning');
        
        setProcessing(true);
        try {
            await api.put(`/pesanan/${order.id}/assign-survei`, {
                petugas_survei: petugas,
                jadwal_survei:  jadwal,
            });
            Swal.fire({ icon: 'success', title: 'Berhasil!', text: `Survei ditugaskan.`, timer: 2000, showConfirmButton: false });
            setSurveyModal({ show: false, order: null, petugas: '', jadwal: '' });
            fetchOrders();
        } catch (err) {
            Swal.fire('Gagal', err.response?.data?.message || 'Gagal menugaskan survei', 'error');
        } finally {
            setProcessing(false);
        }
    };

    const handleMarkAsSurveyCompleted = (order) => {
        setCompletionModal({ 
            show: true, 
            order, 
            volume: order.hasil_volume_est || order.volume_m3 || '', 
            jadwalProd: '' 
        });
    };

    const submitSurveyCompletion = async () => {
        const { order, volume, jadwalProd } = completionModal;
        if (!volume || parseFloat(volume) <= 0) return Swal.fire('Perhatian', 'Volume harus lebih besar dari 0', 'warning');
        if (!jadwalProd) return Swal.fire('Perhatian', 'Jadwal produksi wajib diisi', 'warning');

        setProcessing(true);
        try {
            const isTermin = order.metode_bayar === 'termin';
            const usedDpPct = order.dp_persentase || 30;
            let payload = { volume_m3: parseFloat(volume), jadwal_produksi: jadwalProd };

            if (isTermin) {
                const hargaPerM3 = parseFloat(order.harga_snapshot_per_m3 || 0);
                const pompaFee = order.perlu_pompa ? 500000 : 0; 
                const dpp = (hargaPerM3 * parseFloat(volume)) + pompaFee;
                const ppn = dpp * (parseFloat(order.ppn_persentase || 11) / 100);
                const grandTotal = dpp + ppn;
                const hitungDp = Math.round((grandTotal * usedDpPct) / 100);
                payload.dp_jumlah = hitungDp;
            }

            await api.put(`/pesanan/${order.id}/volume`, payload);
            Swal.fire('Berhasil!', order.metode_bayar === 'tempo' ? 'Volume disahkan. Order langsung masuk ke antrean produksi (Tempo B2B).' : 'Volume disahkan dan tagihan otomatis diperbarui.', 'success');
            setCompletionModal({ show: false, order: null, volume: '', jadwalProd: '' });
            fetchOrders();
        } catch (error) {
            Swal.fire('Gagal', 'Sistem gagal menyimpan pembaruan.', 'error');
        } finally {
            setProcessing(false);
        }
    };


    const handleCancelOrder = async (id) => {
        const { value: reason } = await Swal.fire({
            title: 'Batalkan Pesanan?', text: 'Masukkan alasan pembatalan:',
            input: 'text', inputPlaceholder: 'Alasan pembatalan...',
            showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: 'Batalkan',
        });
        if (reason === undefined) return;
        try {
            Swal.fire({ title: 'Memproses...', didOpen: () => Swal.showLoading() });
            await api.put(`/pesanan/${id}/batal`, { keterangan: reason });
            Swal.fire('Berhasil', 'Pesanan telah dibatalkan.', 'success');
            fetchOrders();
        } catch (error) {
            Swal.fire('Gagal', error.response?.data?.message || 'Gagal membatalkan pesanan', 'error');
        }
    };

    const handleDocumentUpload = async (e, orderId) => {
        const file = e.target.files[0];
        if (!file) return;
        const { value: type } = await Swal.fire({
            title: 'Jenis Dokumen', text: 'Pilih jenis dokumen yang diunggah:',
            input: 'select',
            inputOptions: { 'lab_test': 'Hasil Uji Lab', 'slump_test': 'Hasil Uji Slump', 'surat_jalan': 'Surat Jalan' },
            inputPlaceholder: 'Pilih jenis dokumen', showCancelButton: true, confirmButtonColor: '#f59e0b',
        });
        if (!type || !['lab_test', 'slump_test', 'surat_jalan'].includes(type)) { e.target.value = null; return; }
        setUploadingId(orderId);
        const formData = new FormData();
        formData.append('document', file); formData.append('type', type);
        try {
            Swal.fire({ title: 'Menyimpan...', didOpen: () => Swal.showLoading() });
            await api.post(`/orders/${orderId}/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            Swal.fire('Tersimpan!', 'Dokumen berhasil diunggah.', 'success');
            fetchOrders();
        } catch (error) { Swal.fire('Error', 'Gagal memproses berkas.', 'error'); }
        finally { setUploadingId(null); e.target.value = null; }
    };

    const handleViewDocument = async (orderId) => {
        try {
            Swal.fire({ title: 'Memuat...', didOpen: () => Swal.showLoading() });
            let res;
            try {
                res = await api.get(`/pesanan/${orderId}`);
            } catch (err) {
                 // fallback if alias orders is used
                res = await api.get(`/orders/${orderId}`);
            }
            
            const data = res.data;
            const docs = [];
            
            if (data.pembayaran && data.pembayaran.length > 0) {
                data.pembayaran.forEach(pb => {
                    if (pb.file_bukti) docs.push({ type: 'Bukti Bayar ' + pb.jenis, url: pb.file_bukti, date: pb.dibuat_pada });
                    if (pb.file_invoice) docs.push({ type: 'Invoice ' + pb.jenis, url: pb.file_invoice, date: pb.diverifikasi_pada });
                });
            }
            if (data.pengiriman) {
                if (data.pengiriman.file_surat_jalan) docs.push({ type: 'Surat Jalan', url: data.pengiriman.file_surat_jalan, date: data.pengiriman.dibuat_pada });
                if (data.pengiriman.foto_uji_slump) docs.push({ type: 'Foto Uji Slump', url: data.pengiriman.foto_uji_slump, date: data.pengiriman.uji_slump_pada });
            }
            if (data.file_uji_lab) docs.push({ type: 'Hasil Uji Lab', url: data.file_uji_lab, date: data.uji_lab_pada });

            if (docs.length === 0) { Swal.fire('Kosong', 'Belum ada dokumen untuk pesanan ini.', 'info'); return; }
            
            const docListHtml = docs.map(doc => {
                const url = `http://127.0.0.1:5000${(doc.url||'').replace(/\\/g, '/')}`;
                const date = new Date(doc.date).toLocaleString('id-ID');
                return `<a href="${url}" target="_blank" rel="noreferrer" 
                    style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;text-decoration:none;color:#0f172a;font-weight:700;background:#fff;transition:all 0.2s;"
                    onmouseover="this.style.borderColor='#f59e0b';this.style.background='#fffbeb'" 
                    onmouseout="this.style.borderColor='#e2e8f0';this.style.background='#fff'">
                    <span>${doc.type}</span>
                    <span style="font-size:11px;color:#94a3b8;">${date}</span>
                </a>`;
            }).join('');
            Swal.fire({
                title: `Dokumen ${orderId}`,
                html: `<div style="text-align:left;max-height:380px;overflow-y:auto;">${docListHtml}</div>`,
                width: 500, confirmButtonText: 'Tutup', confirmButtonColor: '#f59e0b',
            });
        } catch (error) { Swal.fire('Error', 'Gagal memuat dokumen', 'error'); }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>Memuat data pesanan...</span>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    );

    const needsSurveyOrders    = orders.filter(o => o.status === 'menunggu_survei');
    const pendingPaymentOrders = orders.filter(o => o.status === 'menunggu_pembayaran');
    const historyOrders        = orders.filter(o => o.status !== 'menunggu_survei' && o.status !== 'menunggu_pembayaran');
    const filteredHistory      = applyFilters(historyOrders, {
        search, searchKeys: ['id', 'nama_pelanggan', 'nama_proyek'],
        dateFrom, dateTo, dateKey: 'dibuat_pada',
        filters: [{ key: 'status', value: filterStatus }, { key: 'metode_bayar', value: filterPayMethod }],
    });

    const handleExport = () => {
        const columns = [
            { header: 'Tanggal', key: 'dibuat_pada', formatter: formatTanggal },
            { header: 'ID Pesanan', key: 'id' },
            { header: 'Pelanggan', key: 'nama_pelanggan' },
            { header: 'Proyek', key: 'nama_proyek' },
            { header: 'Mutu', key: 'kode_mutu' },
            { header: 'Volume (m³)', key: 'volume_m3' },
            { header: 'Metode Bayar', key: 'metode_bayar', formatter: v => v === 'termin' ? 'Termin' : v === 'tempo' ? 'Tempo' : 'Tunai' },
            { header: 'Status', key: 'status', formatter: v => v.replace(/_/g,' ').toUpperCase() },
        ];
        exportToExcel(filteredHistory, columns, 'Riwayat_Pesanan_Sales', 'Pesanan');
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`}</style>

            {/* â”€â”€ Page Header â”€â”€ */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Kelola Pesanan</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Pantau dan kelola seluruh pesanan beton masuk</p>
                </div>
                <button onClick={fetchOrders} style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#64748b'; }}>
                    Refresh
                </button>
            </div>

            {/* â”€â”€ Pending Survey â”€â”€ */}
            {needsSurveyOrders.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', transition: 'all 0.25s' }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                >
                    <div style={{ padding: '18px 24px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid #fde68a' }}>
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <AlertTriangle size={18} color="#d97706" />
                        </div>
                        <div>
                            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#92400e' }}>Menunggu Survey Lokasi</h2>
                            <p style={{ fontSize: '12px', color: '#b45309' }}>{needsSurveyOrders.length} pesanan perlu dikonfirmasi volume</p>
                        </div>
                    </div>
                    <div style={{ padding: '20px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                        {needsSurveyOrders.map(order => (
                            <div key={order.id} style={{ background: '#fff', border: '1px solid #fde68a', borderRadius: '14px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', transition: 'all 0.2s' }}
                                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(245,158,11,0.12)'; e.currentTarget.style.borderColor = '#f59e0b'; }}
                                onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; e.currentTarget.style.borderColor = '#fde68a'; }}
                            >
                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#d97706', background: 'rgba(245,158,11,0.08)', padding: '3px 10px', borderRadius: '6px', display: 'inline-block', marginBottom: '10px', letterSpacing: '0.5px' }}>#{order.id}</div>
                                <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>{order.nama_pelanggan}</h3>
                                <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px', lineHeight: 1.5 }}>{order.nama_lokasi || order.nama_proyek}</p>

                                {/* Info penugasan */}
                                {order.petugas_survei ? (
                                    <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '8px 12px', marginBottom: '12px', fontSize: '11px' }}>
                                        <div style={{ fontWeight: 700, color: '#16a34a', marginBottom: '2px' }}>✓ Sudah Ditugaskan</div>
                                        <div style={{ color: '#166534' }}>Petugas: <strong>{order.petugas_survei}</strong></div>
                                        {order.jadwal_survei && <div style={{ color: '#166534', marginTop: '2px' }}>
                                            Jadwal: {new Date(order.jadwal_survei).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                        </div>}
                                    </div>
                                ) : (
                                    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '8px 12px', marginBottom: '12px', fontSize: '11px', color: '#dc2626', fontWeight: 600 }}>
                                        ⚠ Belum ditugaskan ke petugas
                                    </div>
                                )}

                                {/* Hasil Survei */}
                                {order.waktu_survei && (
                                    <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', marginBottom: '12px', fontSize: '11px' }}>
                                        <div style={{ fontWeight: 700, color: '#334155', marginBottom: '2px' }}>✓ Telah Disurvei Lapangan</div>
                                        <div style={{ color: '#475569' }}>Estimasi Volume: <strong style={{color:'#f59e0b'}}>{order.hasil_volume_est} m³</strong></div>
                                        {order.hasil_catatan && <div style={{ color: '#64748b', fontStyle: 'italic', marginTop:'2px' }}>"{order.hasil_catatan}"</div>}
                                    </div>
                                )}

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {/* Tombol tugaskan / ubah */}
                                    <button onClick={() => handleAssignSurvei(order)}
                                        style={{ width: '100%', padding: '10px', background: order.petugas_survei ? '#f8fafc' : 'linear-gradient(135deg,#f59e0b,#d97706)', color: order.petugas_survei ? '#475569' : '#0f172a', fontWeight: 800, fontSize: '12px', borderRadius: '10px', border: order.petugas_survei ? '1px solid #e2e8f0' : 'none', cursor: 'pointer', transition: 'all 0.2s' }}
                                        onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                                        onMouseLeave={e => e.currentTarget.style.opacity = '1'}>
                                        {order.petugas_survei ? '✎ Ubah Penugasan' : '+ Tugaskan Petugas'}
                                    </button>
                                    <button onClick={() => handleMarkAsSurveyCompleted(order)}
                                        style={{ width: '100%', padding: '10px', background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', fontWeight: 800, fontSize: '12px', borderRadius: '10px', border: 'none', cursor: 'pointer', boxShadow: '0 4px 12px rgba(16,185,129,0.2)', transition: 'all 0.2s' }}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                        Sahkan Volume & Selesai
                                    </button>
                                    <button onClick={() => handleCancelOrder(order.id)}
                                        style={{ width: '100%', padding: '8px', background: 'none', color: '#ef4444', fontSize: '11px', fontWeight: 700, borderRadius: '8px', border: '1px solid #fecaca', cursor: 'pointer', transition: 'all 0.2s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'none'}>
                                        Batalkan Pesanan
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Pending Payment */}
            <Card>
                <SectionHeader icon={Clock} title={`Menunggu Pembayaran (${pendingPaymentOrders.length})`} color="#d97706" />
                <div style={{ padding: '0' }}>
                    {pendingPaymentOrders.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>
                            Tidak ada pesanan menunggu pembayaran saat ini.
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
                                <thead>
                                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                        {['ID', 'Pelanggan', 'Mutu & Volume', 'Metode', 'Tagihan'].map(h => (
                                            <th key={h} style={{ padding: '13px 18px', textAlign: 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingPaymentOrders.map(order => {
                                        const isTermin = order.metode_bayar === 'termin';
                                        const displayAmount = isTermin ? order.dp_jumlah : (parseFloat(order.harga_snapshot_per_m3 || 0) * parseFloat(order.volume_m3 || 0));
                                        return (
                                            <tr key={order.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                                onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                                <td style={{ padding: '14px 18px', fontFamily: 'monospace', fontSize: '12px', fontWeight: 700, color: '#94a3b8' }}>{order.id}</td>
                                                <td style={{ padding: '14px 18px', fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{order.nama_pelanggan}</td>
                                                <td style={{ padding: '14px 18px' }}>
                                                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '4px 10px', borderRadius: '6px' }}>
                                                        {order.kode_mutu} | {order.volume_m3} m3
                                                    </span>
                                                </td>
                                        <td style={{ padding: '14px 18px' }}>
                                                    <span style={{ fontSize: '11px', fontWeight: 700, background: order.metode_bayar === 'termin' ? '#fffbeb' : order.metode_bayar === 'tempo' ? '#faf5ff' : '#f0fdf4', border: `1px solid ${order.metode_bayar === 'termin' ? '#fcd34d' : order.metode_bayar === 'tempo' ? '#d8b4fe' : '#86efac'}`, color: order.metode_bayar === 'termin' ? '#d97706' : order.metode_bayar === 'tempo' ? '#7c3aed' : '#16a34a', borderRadius: '100px', padding: '3px 10px' }}>
                                                        {order.metode_bayar === 'termin' ? 'Termin' : order.metode_bayar === 'tempo' ? 'Tempo' : 'Tunai'}
                                                    </span>
                                                </td>
                                                <td style={{ padding: '14px 18px' }}>
                                                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#16a34a' }}>Rp {displayAmount?.toLocaleString('id-ID')}</div>
                                                    {isTermin && <div style={{ fontSize: '11px', color: '#94a3b8' }}>DP dari total</div>}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </Card>

            {/* â”€â”€ Riwayat Semua Pesanan â”€â”€ */}
            <Card>
                <SectionHeader icon={Package} title="Riwayat Semua Pesanan" color="#3b82f6">
                    <button onClick={handleExport} style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#475569', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                        Export Excel
                    </button>
                </SectionHeader>

                <div style={{ padding: '16px 24px' }}>
                    <TableFilter
                        searchValue={search} onSearchChange={setSearch}
                        searchPlaceholder="Cari ID, nama customer, proyek..."
                        dateFrom={dateFrom} onDateFromChange={setDateFrom}
                        dateTo={dateTo} onDateToChange={setDateTo}
                        filters={[
                            { key: 'status', label: 'Status', value: filterStatus, onChange: setFilterStatus,
                                options: [
                                    { value: 'review_pembayaran', label: 'Verifikasi Pembayaran' },
                                    { value: 'antrian_produksi', label: 'Antrean Produksi' },
                                    { value: 'sedang_produksi', label: 'Sedang Produksi' },
                                    { value: 'sedang_kirim', label: 'Sedang Dikirim' },
                                    { value: 'menunggu_pelunasan', label: 'Menunggu Pelunasan' },
                                    { value: 'review_pelunasan', label: 'Verifikasi Pelunasan' },
                                    { value: 'selesai', label: 'Selesai' },
                                    { value: 'dibatalkan', label: 'Dibatalkan' },
                                ] },
                            { key: 'metode_bayar', label: 'Metode Bayar', value: filterPayMethod, onChange: setFilterPayMethod,
                                options: [{ value: 'termin', label: 'Termin' }, { value: 'tunai', label: 'Tunai' }] },
                        ]}
                        onReset={() => { setSearch(''); setDateFrom(''); setDateTo(''); setFilterStatus(''); setFilterPayMethod(''); }}
                    />
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1100px' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {['Tanggal', 'ID', 'Pelanggan', 'Proyek', 'Mutu & Vol', 'Harga', 'Bayar', 'Status', 'Aksi'].map(h => (
                                    <th key={h} style={{ padding: '13px 16px', textAlign: h === 'Aksi' ? 'right' : 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredHistory.map(order => (
                                <tr key={order.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                    onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                    <td style={{ padding: '14px 16px', fontSize: '12px', color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>
                                        {new Date(order.dibuat_pada).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </td>
                                    <td style={{ padding: '14px 16px', fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, color: '#94a3b8' }}>{order.id}</td>
                                    <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{order.nama_pelanggan}</td>
                                    <td style={{ padding: '14px 16px', fontSize: '13px', color: '#475569', maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.nama_proyek}</td>
                                    <td style={{ padding: '14px 16px' }}>
                                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#475569', background: '#f1f5f9', padding: '3px 9px', borderRadius: '6px' }}>
                                            {order.kode_mutu} · {order.volume_m3}m³
                                        </span>
                                    </td>
                                    <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: 800, color: '#16a34a', whiteSpace: 'nowrap' }}>
                                        Rp {(parseFloat(order.harga_snapshot_per_m3 || 0) * parseFloat(order.volume_m3 || 0)).toLocaleString('id-ID')}
                                    </td>
                                    <td style={{ padding: '14px 16px' }}>
                                        <span style={{ fontSize: '11px', fontWeight: 700, background: order.metode_bayar === 'termin' ? '#fffbeb' : order.metode_bayar === 'tempo' ? '#faf5ff' : '#f0fdf4', border: `1px solid ${order.metode_bayar === 'termin' ? '#fcd34d' : order.metode_bayar === 'tempo' ? '#d8b4fe' : '#86efac'}`, color: order.metode_bayar === 'termin' ? '#d97706' : order.metode_bayar === 'tempo' ? '#7c3aed' : '#16a34a', borderRadius: '100px', padding: '3px 9px' }}>
                                            {order.metode_bayar === 'termin' ? 'Termin' : order.metode_bayar === 'tempo' ? 'Tempo' : 'Tunai'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '14px 16px' }}>{statusStyle(order.status)}</td>
                                    <td style={{ padding: '14px 16px' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                                            <button onClick={() => handleViewDocument(order.id)} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#475569', whiteSpace: 'nowrap', transition: 'all 0.2s' }}
                                                onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; }}
                                                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                                                Dokumen
                                            </button>
                                            {!['selesai', 'dibatalkan', 'sedang_kirim'].includes(order.status) && (
                                                <button onClick={() => handleCancelOrder(order.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: 600, color: '#ef4444', textDecoration: 'underline', padding: '2px 4px' }}>
                                                    Batalkan
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredHistory.length === 0 && (
                                <tr>
                                    <td colSpan="9" style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>
                                        Tidak ada data yang cocok dengan filter.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* â”€â”€ Modals â”€â”€ */}
            {/* Modal Tugaskan Survei */}
            <Modal
                show={surveyModal.show}
                onClose={() => setSurveyModal({ ...surveyModal, show: false })}
                title="Tugaskan Survei"
                subtitle={surveyModal.order ? `ID: ${surveyModal.order.id} — ${surveyModal.order.nama_pelanggan}` : ''}
                icon={Calendar}
                accentColor="#f59e0b"
                footer={(
                    <>
                        <button onClick={() => setSurveyModal({ ...surveyModal, show: false })} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff', fontWeight: 700, color: '#64748b', cursor: 'pointer' }}>Batal</button>
                        <button onClick={submitAssignSurvei} disabled={processing} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#f59e0b,#d97706)', fontWeight: 800, color: '#fff', cursor: 'pointer', boxShadow: '0 4px 12px rgba(245,158,11,0.2)' }}>
                            {processing ? 'Memproses...' : 'Tugaskan Sekarang'}
                        </button>
                    </>
                )}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Petugas Survei Lapangan</label>
                        <select 
                            value={surveyModal.petugas} 
                            onChange={e => setSurveyModal({ ...surveyModal, petugas: e.target.value })}
                            style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontSize: '14px', fontWeight: 600, outline: 'none' }}
                        >
                            <option value="">-- Pilih Petugas --</option>
                            {timLapangan.map(t => <option key={t.username} value={t.username}>{t.nama_lengkap}</option>)}
                        </select>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Jadwal Rencana Survei</label>
                        <input 
                            type="datetime-local" 
                            value={surveyModal.jadwal}
                            onChange={e => setSurveyModal({ ...surveyModal, jadwal: e.target.value })}
                            style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontSize: '14px', fontWeight: 600, outline: 'none', boxSizing: 'border-box' }}
                        />
                    </div>
                </div>
            </Modal>

            {/* Modal Sahkan Volume & Selesai */}
            <Modal
                show={completionModal.show}
                onClose={() => setCompletionModal({ ...completionModal, show: false })}
                title="Sahkan Hasil Survei"
                subtitle={completionModal.order ? `Konfirmasi volume final untuk proyek ${completionModal.order.nama_proyek}` : ''}
                icon={CheckCircle2}
                accentColor="#10b981"
                maxWidth="550px"
                footer={(
                    <>
                        <button onClick={() => setCompletionModal({ ...completionModal, show: false })} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #e2e8f0', background: '#fff', fontWeight: 700, color: '#64748b', cursor: 'pointer' }}>Batal</button>
                        <button onClick={submitSurveyCompletion} disabled={processing} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg,#10b981,#059669)', fontWeight: 800, color: '#fff', cursor: 'pointer', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}>
                            {processing ? 'Memproses...' : 'Sahkan & Terbitkan Tagihan'}
                        </button>
                    </>
                )}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '12px', padding: '14px', display: 'flex', gap: '12px' }}>
                        <div style={{ color: '#16a34a' }}><Package size={20} /></div>
                        <div style={{ fontSize: '13px', color: '#166534', lineHeight: 1.5 }}>
                            <strong>Instruksi:</strong> Masukkan volume beton aktual hasil survei lapangan. Sistem akan menghitung ulang total tagihan secara otomatis.
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Volume Final (m³)</label>
                            <input 
                                type="number" step="0.1"
                                value={completionModal.volume}
                                onChange={e => setCompletionModal({ ...completionModal, volume: e.target.value })}
                                style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontSize: '16px', fontWeight: 800, outline: 'none', boxSizing: 'border-box', color: '#10b981' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Jadwal Produksi</label>
                            <input 
                                type="datetime-local" 
                                value={completionModal.jadwalProd}
                                onChange={e => setCompletionModal({ ...completionModal, jadwalProd: e.target.value })}
                                style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1.5px solid #e2e8f0', background: '#f8fafc', fontSize: '14px', fontWeight: 600, outline: 'none', boxSizing: 'border-box' }}
                            />
                        </div>
                    </div>

                    {completionModal.order?.metode_bayar === 'termin' && (
                        <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '12px', padding: '14px', fontSize: '12px', color: '#92400e' }}>
                            <strong>Info Pembayaran Termin:</strong> Sistem akan memotong <strong>DP ({completionModal.order.dp_persentase || 30}%)</strong> dari Grand Total (termasuk PPN) berdasarkan volume final di atas.
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
}


