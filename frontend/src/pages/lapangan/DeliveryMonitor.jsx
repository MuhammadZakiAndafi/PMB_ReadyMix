import React, { useEffect, useState, useContext } from 'react';
import api from '../../utils/api';
import { AuthContext } from '../../context/AuthContext';
import Swal from 'sweetalert2';
import { exportToExcel, formatTanggal } from '../../utils/exportExcel';
import { handleViewDocument } from '../../utils/documentUtils';
import {
    Truck, MapPin, Activity, Navigation, FileText, CheckCircle2,
    Search, Filter, DownloadCloud, RefreshCw, Clock, ChevronRight,
    AlertCircle, Package, Layers, Info, Map as MapIcon
} from 'lucide-react';

const css = `
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.6}}
@keyframes slideLeft{from{opacity:0;transform:translateX(10px)}to{opacity:1;transform:translateX(0)}}
.premium-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
.premium-card:hover { transform: translateY(-4px); box-shadow: 0 12px 30px rgba(0,0,0,0.08) !important; }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.history-row:hover { background: #fafafa; }
`;

const STATUS_MAP = {
    sedang_kirim:                { label: 'Dikirim',          bg: '#ecfdf5', border: '#6ee7b7', text: '#059669', icon: Truck },
    menunggu_pelunasan:          { label: 'Pelunasan',        bg: '#fff1f2', border: '#fda4af', text: '#e11d48', icon: AlertCircle },
    review_pelunasan:            { label: 'Verif. Pelunasan', bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', icon: Clock },
    menunggu_konfirmasi_selesai: { label: 'Konfirm. Selesai', bg: '#f0fdf4', border: '#6ee7b7', text: '#059669', icon: Info },
    selesai:                     { label: 'Selesai',          bg: '#f0fdf4', border: '#86efac', text: '#16a34a', icon: CheckCircle2 },
};

function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || { label: (status||'').replace(/_/g,' '), bg: '#f8fafc', border: '#e2e8f0', text: '#64748b', icon: Activity };
    const Icon = s.icon;
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize:'11px', fontWeight:700, background:s.bg, border:`1px solid ${s.border}`, color:s.text, borderRadius:'100px', padding:'4px 12px', whiteSpace:'nowrap' }}>
            <Icon size={12} /> {s.label}
        </span>
    );
}

export default function DeliveryMonitor() {
    const { user } = useContext(AuthContext);
    const [deliveries, setDeliveries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    useEffect(() => { fetchDeliveries(); }, []);

    const fetchDeliveries = async () => {
        setLoading(true);
        try {
            const [pesananRes, pengirimanRes] = await Promise.all([
                api.get('/pesanan'),
                api.get('/pengiriman'),
            ]);
            const relevant = pesananRes.data.filter(o =>
                ['sedang_kirim','menunggu_pelunasan','review_pelunasan','menunggu_konfirmasi_selesai','selesai'].includes(o.status)
            );
            const enriched = relevant.map(o => ({
                ...o,
                pengiriman: pengirimanRes.data.find(p => p.pesanan_id === o.id) || null,
            }));
            setDeliveries(enriched);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleUploadSlump = async (nomorSJ, namaProyek) => {
        if (!nomorSJ) return;
        const { value: slumpValue } = await Swal.fire({
            title: 'Input Hasil Uji Slump',
            html: `<p style="font-size:13px;color:#475569;margin-bottom:12px"><b>${namaProyek}</b></p>
                   <label style="display:block;font-size:11px;font-weight:700;color:#64748b;margin-bottom:6px">Nilai Slump (cm)</label>
                   <input id="swal-slump" type="number" min="0" max="30" step="0.5" placeholder="Contoh: 12" class="swal2-input" style="width:100%;margin:0;" />`,
            showCancelButton: true, confirmButtonText: 'Lanjut Upload Foto', confirmButtonColor: '#3b82f6',
            preConfirm: () => {
                const val = document.getElementById('swal-slump').value;
                if (!val) { Swal.showValidationMessage('Nilai slump wajib diisi'); return false; }
                return val;
            }
        });
        if (!slumpValue) return;

        const { value: file } = await Swal.fire({
            title: 'Upload Foto Hasil Slump',
            input: 'file', inputAttributes: { accept: 'image/*,application/pdf' },
            showCancelButton: true, confirmButtonText: 'Upload & Simpan', confirmButtonColor: '#10b981',
        });
        if (!file) return;
        try {
            Swal.fire({ title: 'Mengunggah...', didOpen: () => Swal.showLoading() });
            const fd = new FormData();
            fd.append('document', file);
            fd.append('hasil', slumpValue);
            await api.put(`/pengiriman/${nomorSJ}/uji-slump`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            Swal.fire({ icon: 'success', title: `Slump ${slumpValue} cm tersimpan!`, timer: 2000, showConfirmButton: false });
            fetchDeliveries();
        } catch (e) {
            Swal.fire('Gagal', e.response?.data?.message || 'Gagal upload slump', 'error');
        }
    };

    const handleSelesaikanCepat = async (order) => {
        const nomorSJ = order.pengiriman?.nomor_surat_jalan;
        if (!nomorSJ) { Swal.fire('Error', 'Data Surat Jalan tidak ditemukan', 'error'); return; }

        if (order.perlu_uji_slump && !order.pengiriman?.hasil_uji_slump) {
            const { isConfirmed } = await Swal.fire({
                icon: 'warning', title: 'Uji Slump Belum Diisi',
                text: 'Pesanan ini memerlukan uji slump. Lanjutkan tanpa data slump?',
                showCancelButton: true, confirmButtonColor: '#ef4444',
                confirmButtonText: 'Lanjutkan', cancelButtonText: 'Isi Slump Dulu',
            });
            if (!isConfirmed) { handleUploadSlump(nomorSJ, order.nama_proyek); return; }
        }

        const nextLabel = order.metode_bayar === 'termin' ? '"Menunggu Pelunasan"' : '"Menunggu Konfirmasi Keuangan"';
        const { isConfirmed } = await Swal.fire({
            title: 'Konfirmasi Pengiriman Selesai',
            html: `<p style="font-size:13px;color:#475569">Semua beton sudah selesai diturunkan di lokasi <b>${order.nama_proyek}</b>?</p>
                   <p style="font-size:11px;color:#94a3b8;margin-top:8px">Status pesanan akan berubah ke ${nextLabel}.</p>`,
            icon: 'question', showCancelButton: true,
            confirmButtonColor: '#10b981', confirmButtonText: 'Ya, Selesaikan!',
            cancelButtonText: 'Batal',
        });
        if (!isConfirmed) return;

        try {
            Swal.fire({ title: 'Memproses...', didOpen: () => Swal.showLoading() });
            await api.post(`/pengiriman/${nomorSJ}/selesai-cepat`);
            Swal.fire({ icon: 'success', title: 'Pengiriman Selesai!', timer: 2000, showConfirmButton: false });
            fetchDeliveries();
        } catch (e) {
            Swal.fire('Gagal', e.response?.data?.message || 'Gagal menyelesaikan pengiriman', 'error');
        }
    };

    if (loading) return (
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'400px', flexDirection: 'column', gap:'16px' }}>
            <style>{css}</style>
            <div style={{ width:'40px', height:'40px', borderRadius:'50%', border:'4px solid #e2e8f0', borderTopColor:'#f59e0b', animation:'spin 0.8s linear infinite' }} />
            <span style={{ fontSize:'14px', fontWeight:800, color:'#94a3b8' }}>Menghubungkan ke Tim Lapangan...</span>
        </div>
    );

    const activeDeliveries  = deliveries.filter(d => d.status === 'sedang_kirim');
    const historyDeliveries = deliveries.filter(d => d.status !== 'sedang_kirim');
    const filtered = historyDeliveries.filter(d => {
        const matchSearch = !search || d.id.includes(search) || (d.nama_proyek||'').toLowerCase().includes(search.toLowerCase()) || (d.nama_pelanggan||'').toLowerCase().includes(search.toLowerCase());
        const matchStatus = !filterStatus || d.status === filterStatus;
        return matchSearch && matchStatus;
    });

    return (
        <div style={{ display:'flex', flexDirection:'column', gap:'24px', animation:'fadeUp 0.5s ease-out' }}>
            <style>{css}</style>

            {/* ── HEADER & STATS ── */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'20px' }}>
                <div>
                    <h1 style={{ fontSize:'28px', fontWeight:900, color:'#0f172a', letterSpacing:'-0.8px', marginBottom:'4px' }}>Monitor Pengantaran</h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px' }}>
                        <MapPin size={14} color="#f59e0b" />
                        <span>Live Tracking & Konfirmasi Lapangan</span>
                    </div>
                </div>
                <div style={{ display:'flex', gap:'12px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '6px 16px', alignItems: 'center', gap: '12px', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Tugas Aktif</div>
                            <div style={{ fontSize: '16px', fontWeight: 900, color: '#f59e0b' }}>{activeDeliveries.length} Rombongan</div>
                        </div>
                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#fffbeb', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Truck size={18} color="#d97706" style={{ animation: activeDeliveries.length > 0 ? 'pulse 2s infinite' : 'none' }} />
                        </div>
                    </div>
                    <button onClick={fetchDeliveries}
                        style={{ background:'#0f172a', border:'none', borderRadius:'12px', padding:'12px', cursor:'pointer', color:'#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#1e293b'}
                        onMouseLeave={e => e.currentTarget.style.background = '#0f172a'}>
                        <RefreshCw size={18} />
                    </button>
                </div>
            </div>

            {/* ── SECTION: AKTIF ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <div style={{ width: '4px', height: '16px', background: '#f59e0b', borderRadius: '2px' }} />
                    <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>Pengantaran Sedang Berlangsung</h2>
                </div>

                {activeDeliveries.length === 0 ? (
                    <div style={{ background: '#fff', border: '1.5px dashed #e2e8f0', borderRadius: '20px', padding: '60px 20px', textAlign: 'center' }}>
                        <div style={{ width: '60px', height: '60px', background: '#f8fafc', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                            <Truck size={30} color="#cbd5e1" />
                        </div>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: '#94a3b8' }}>Tidak ada pengantaran aktif</div>
                        <p style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>Tunggu tim produksi menerbitkan surat jalan baru.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '20px' }}>
                        {activeDeliveries.map(order => {
                            const pg = order.pengiriman;
                            const trukList = pg?.truk || [];
                            const hasSlump = !!pg?.hasil_uji_slump;

                            return (
                                <div key={order.id} className="premium-card" style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:'22px', overflow:'hidden', boxShadow:'0 4px 15px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column' }}>
                                    <div style={{ padding:'20px 24px', borderBottom:'1px solid #f1f5f9', background:'linear-gradient(135deg, #fff, #f8fafc)' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                                    <span style={{ fontSize: '10px', fontWeight: 800, color: '#f59e0b', background: '#fffbeb', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: '6px' }}>{order.id}</span>
                                                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8' }}>• {pg?.nomor_surat_jalan}</span>
                                                </div>
                                                <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>{order.nama_proyek}</h3>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a' }}>{order.volume_m3} <span style={{ fontSize: '12px', color: '#94a3b8' }}>m³</span></div>
                                                <div style={{ fontSize: '11px', fontWeight: 700, color: '#d97706' }}>{order.kode_mutu}</div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#eff6ff', padding: '10px 14px', borderRadius: '12px', border: '1px solid #bfdbfe' }}>
                                            <MapPin size={16} color="#2563eb" />
                                            <div style={{ fontSize: '12px', color: '#1e40af', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {order.alamat_lengkap || order.nama_lokasi}
                                            </div>
                                        </div>
                                    </div>

                                    <div style={{ padding: '20px 24px', flex: 1 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Rombongan Armada ({trukList.length})</div>
                                            {order.perlu_pompa && <span style={{ fontSize: '9px', fontWeight: 800, background: '#fdf4ff', border: '1px solid #f5d0fe', color: '#a21caf', padding: '1px 6px', borderRadius: '4px' }}>POMPA</span>}
                                        </div>

                                        <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '8px' }} className="no-scrollbar">
                                            {trukList.map((truk, i) => (
                                                <div key={i} style={{ minWidth: '130px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '12px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <Truck size={14} color="#94a3b8" />
                                                        <div style={{ fontSize: '10px', fontWeight: 800, color: '#0f172a' }}>{truk.kapasitas_m3}m³</div>
                                                    </div>
                                                    <div style={{ fontSize: '12px', fontWeight: 800, color: '#1e293b' }}>{truk.no_polisi}</div>
                                                    <div style={{ fontSize: '10px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{truk.nama_pengemudi || '—'}</div>
                                                </div>
                                            ))}
                                            {pg?.no_polisi_pompa && (
                                                <div style={{ minWidth: '130px', background: '#fdf4ff', border: '1px solid #f5d0fe', borderRadius: '14px', padding: '12px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <Activity size={14} color="#a21caf" />
                                                        <div style={{ fontSize: '10px', fontWeight: 800, color: '#701a75' }}>PUMP</div>
                                                    </div>
                                                    <div style={{ fontSize: '12px', fontWeight: 800, color: '#701a75' }}>{pg.no_polisi_pompa}</div>
                                                    <div style={{ fontSize: '10px', color: '#a21caf' }}>Truk Pompa</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div style={{ padding: '12px 24px 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.alamat_lengkap || order.nama_lokasi || '')}`}
                                            target="_blank" rel="noreferrer"
                                            style={{ gridColumn: '1 / -1', display:'flex', alignItems:'center', justifyContent:'center', gap:'8px', background:'rgba(37,99,235,0.05)', border:'1.5px solid #bfdbfe', borderRadius:'14px', padding:'12px', textDecoration:'none', fontSize:'13px', fontWeight:800, color:'#2563eb' }}>
                                            <Navigation size={16} /> Navigasi Maps
                                        </a>

                                        {order.perlu_uji_slump && (
                                            <button onClick={() => handleUploadSlump(pg?.nomor_surat_jalan, order.nama_proyek)}
                                                style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'8px', background: hasSlump?'#f0fdf4':'#fef2f2', border:`1.5px solid ${hasSlump?'#86efac':'#fca5a5'}`, borderRadius:'14px', padding:'12px', cursor:'pointer', fontSize:'12px', fontWeight:800, color:hasSlump?'#16a34a':'#dc2626' }}>
                                                {hasSlump ? <CheckCircle2 size={16} /> : <Activity size={16} />}
                                                {hasSlump ? `Slump: ${pg?.hasil_uji_slump}cm` : 'Upload Slump'}
                                            </button>
                                        )}
                                        <button onClick={() => handleViewDocument(order.id, user)}
                                            style={{ gridColumn: order.perlu_uji_slump ? 'auto' : '1 / -1', display:'flex', alignItems:'center', justifyContent:'center', gap:'8px', background:'#f8fafc', border:'1.5px solid #e2e8f0', borderRadius:'14px', padding:'12px', cursor:'pointer', fontSize:'12px', fontWeight:800, color:'#475569' }}>
                                            <FileText size={16} /> Surat Jalan
                                        </button>

                                        <button onClick={() => handleSelesaikanCepat(order)}
                                            style={{ gridColumn: '1 / -1', display:'flex', alignItems:'center', justifyContent:'center', gap:'10px', background:'linear-gradient(135deg,#10b981,#059669)', border:'none', borderRadius:'16px', padding:'16px', cursor:'pointer', fontSize:'14px', fontWeight:900, color:'#fff', boxShadow:'0 8px 24px rgba(16,185,129,0.25)', marginTop: '8px' }}>
                                            <CheckCircle2 size={18} /> Selesaikan Pengiriman
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── SECTION: RIWAYAT ── */}
            <div style={{ background:'#fff', border:'1px solid #e2e8f0', borderRadius:'24px', boxShadow:'0 4px 15px rgba(0,0,0,0.03)', overflow:'hidden' }}>
                <div style={{ padding:'24px', borderBottom:'1px solid #f1f5f9', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap: 'wrap', gap: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', background: '#f1f5f9', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <FileText size={20} color="#475569" />
                        </div>
                        <div>
                            <h2 style={{ fontSize:'16px', fontWeight:800, color:'#0f172a' }}>Riwayat Pengantaran</h2>
                            <p style={{ fontSize: '12px', color: '#94a3b8' }}>Total {historyDeliveries.length} tugas selesai</p>
                        </div>
                    </div>
                    <button onClick={() => exportToExcel(filtered, [
                        { header:'ID', key:'id' }, { header:'Proyek', key:'nama_proyek' },
                        { header:'Pelanggan', key:'nama_pelanggan' }, { header:'Volume', key:'volume_m3' },
                        { header:'Status', key:'status' }, { header:'Tanggal', key:'diperbarui_pada', formatter:formatTanggal },
                    ], 'Riwayat_Pengantaran', 'Sheet1')}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:'12px', padding:'9px 16px', cursor:'pointer', fontSize:'12px', fontWeight:700, color:'#475569' }}>
                        <DownloadCloud size={16} /> Export
                    </button>
                </div>

                <div style={{ padding:'16px 24px', background:'#f8fafc', borderBottom:'1px solid #f1f5f9', display:'flex', gap:'12px', alignItems:'center', flexWrap:'wrap' }}>
                    <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
                        <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari ID, proyek, pelanggan..."
                            style={{ width: '100%', border:'1.5px solid #e2e8f0', borderRadius:'12px', padding:'10px 16px 10px 42px', fontSize:'13px', outline:'none', background: '#fff' }} />
                    </div>
                    <div style={{ position: 'relative' }}>
                        <Filter size={16} color="#94a3b8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                            style={{ border:'1.5px solid #e2e8f0', borderRadius:'12px', padding:'10px 16px 10px 42px', fontSize:'13px', outline:'none', background:'#fff', color:'#475569', appearance: 'none', minWidth: '180px' }}>
                            <option value="">Semua Status</option>
                            <option value="menunggu_pelunasan">Menunggu Pelunasan</option>
                            <option value="review_pelunasan">Verifikasi Pelunasan</option>
                            <option value="menunggu_konfirmasi_selesai">Menunggu Konfirmasi</option>
                            <option value="selesai">Selesai</option>
                        </select>
                    </div>
                </div>

                <div style={{ overflowX:'auto' }}>
                    <table style={{ width:'100%', borderCollapse:'collapse', minWidth:'900px' }}>
                        <thead>
                            <tr style={{ background:'#fff', borderBottom:'2px solid #f1f5f9' }}>
                                {['ID Pesanan','Proyek','Volume & Mutu','Status','Tanggal','Aksi'].map(h => (
                                    <th key={h} style={{ padding:'18px 24px', textAlign:'left', fontSize:'11px', fontWeight:800, color:'#94a3b8', textTransform:'uppercase' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(order => (
                                <tr key={order.id} style={{ borderBottom:'1px solid #f1f5f9', transition:'all 0.2s' }} className="history-row">
                                    <td style={{ padding:'18px 24px' }}>
                                        <div style={{ fontFamily:'monospace', fontSize:'12px', fontWeight: 800, color:'#475569', background: '#f1f5f9', padding: '4px 8px', borderRadius: '6px', display: 'inline-block' }}>{order.id}</div>
                                    </td>
                                    <td style={{ padding:'18px 24px' }}>
                                        <div style={{ fontSize:'14px', fontWeight:800, color:'#0f172a' }}>{order.nama_proyek}</div>
                                        <div style={{ fontSize:'12px', color:'#94a3b8' }}>{order.nama_pelanggan}</div>
                                    </td>
                                    <td style={{ padding:'18px 24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ fontSize:'14px', fontWeight:900, color:'#0f172a' }}>{order.volume_m3}m³</span>
                                            <span style={{ fontSize:'10px', fontWeight:800, background:'#fffbeb', border:'1px solid #fde68a', color:'#d97706', borderRadius:'6px', padding:'2px 8px' }}>{order.kode_mutu}</span>
                                        </div>
                                    </td>
                                    <td style={{ padding:'18px 24px' }}><StatusBadge status={order.status} /></td>
                                    <td style={{ padding:'18px 24px', fontSize:'13px', color:'#64748b' }}>
                                        {order.diperbarui_pada ? new Date(order.diperbarui_pada).toLocaleDateString('id-ID') : '—'}
                                    </td>
                                    <td style={{ padding:'18px 24px' }}>
                                        <button onClick={() => handleViewDocument(order.id, user)}
                                            style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:'10px', padding:'8px 16px', cursor:'pointer', fontSize:'12px', fontWeight:800, color:'#475569' }}>
                                            Detail
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
