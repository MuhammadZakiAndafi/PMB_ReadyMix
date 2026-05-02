import React, { useEffect, useState, useContext, useRef } from 'react';
import api from '../../utils/api';
import { AuthContext } from '../../context/AuthContext';
import {
    MapPin, Navigation, Clock, Calendar, RefreshCw, CheckCircle2,
    AlertTriangle, Camera, ClipboardList, User
} from 'lucide-react';
import Swal from 'sweetalert2';

const css = `
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
input:focus,select:focus,textarea:focus{border-color:#f59e0b!important;box-shadow:0 0 0 3px rgba(245,158,11,0.1)!important;outline:none!important;}
`;

function Panel({ children, style = {}, onClick }) {
    return (
        <div onClick={onClick} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', cursor: onClick ? 'pointer' : 'default', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
        >{children}</div>
    );
}

const inputStyle = {
    width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0',
    borderRadius: '10px', padding: '10px 14px', fontSize: '13px',
    fontWeight: 600, color: '#0f172a', outline: 'none',
    transition: 'all 0.2s', boxSizing: 'border-box',
    fontFamily: "'Outfit', sans-serif",
};

export default function SurveyMonitor() {
    const { user } = useContext(AuthContext);
    const [orders, setOrders]   = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(null); // order id yang sedang di-submit

    // Form state per order
    const [formData, setFormData] = useState({}); // { [orderId]: { foto, catatan, volume } }
    const fileRefs = useRef({});

    const isLapangan = ['tim_lapangan', 'lapangan'].includes(user?.role || user?.peran);

    useEffect(() => { fetchOrders(); }, []);

    const fetchOrders = async () => {
        setLoading(true);
        try {
            const res = await api.get('/pesanan');
            // Filter hanya pesanan yang belum disurvei (waktu_survei masih kosong)
            let filtered = res.data.filter(o => o.status === 'menunggu_survei' && !o.waktu_survei);
            // Tim lapangan: hanya lihat yang ditugaskan ke dirinya
            if (isLapangan) {
                filtered = filtered.filter(o => o.petugas_survei === (user?.username));
            }
            setOrders(filtered);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const getForm = (id) => formData[id] || { foto: null, catatan: '', volume: '' };
    const setForm = (id, patch) => setFormData(prev => ({ ...prev, [id]: { ...getForm(id), ...patch } }));

    const handleSelesaiSurvei = async (order) => {
        const f = getForm(order.id);
        if (!f.volume || parseFloat(f.volume) <= 0) {
            return Swal.fire('Validasi', 'Estimasi volume harus diisi (> 0)', 'warning');
        }

        const confirm = await Swal.fire({
            title: 'Konfirmasi Selesai Survei',
            html: `
                <p style="text-align:left;font-size:13px;color:#475569;margin-bottom:8px">
                    Proyek: <strong>${order.nama_proyek}</strong>
                </p>
                <p style="text-align:left;font-size:13px;color:#475569">
                    Volume estimasi: <strong style="color:#f59e0b">${f.volume} m³</strong>
                </p>
                ${!f.foto ? '<p style="text-align:left;font-size:12px;color:#ef4444;margin-top:8px">⚠ Foto bukti belum dilampirkan</p>' : ''}
            `,
            showCancelButton: true,
            confirmButtonColor: '#10b981',
            confirmButtonText: 'Ya, Selesai',
            cancelButtonText: 'Batal',
        });
        if (!confirm.isConfirmed) return;

        setSubmitting(order.id);
        try {
            Swal.fire({ title: 'Menyimpan...', didOpen: () => Swal.showLoading() });
            const fd = new FormData();
            fd.append('hasil_volume_est', f.volume);
            fd.append('hasil_catatan', f.catatan || '');
            if (f.foto) fd.append('foto_survei', f.foto);

            await api.put(`/pesanan/${order.id}/selesai-survei`, fd, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            Swal.fire({ icon: 'success', title: 'Survei Selesai!', text: 'Pesanan diteruskan ke tahap pembayaran.', timer: 2000, showConfirmButton: false });
            fetchOrders();
        } catch (err) {
            Swal.fire('Gagal', err.response?.data?.message || 'Gagal menyimpan hasil survei', 'error');
        } finally { setSubmitting(null); }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat tugas survei...</span>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>
                        {isLapangan ? 'Tugas Survei Saya' : 'Monitor Survei'}
                    </h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>
                        {isLapangan
                            ? `Login sebagai ${user?.nama || user?.name} — menampilkan tugas survei yang ditugaskan ke Anda`
                            : 'Semua pesanan yang menunggu survei kebutuhan volume'}
                    </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 800, background: orders.length > 0 ? '#fef2f2' : '#f8fafc', border: `1px solid ${orders.length > 0 ? '#fca5a5' : '#e2e8f0'}`, color: orders.length > 0 ? '#dc2626' : '#94a3b8', borderRadius: '10px', padding: '7px 14px' }}>
                        {orders.length} Perlu Survei
                    </span>
                    <button onClick={fetchOrders} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                </div>
            </div>

            {/* Info banner */}
            <div style={{ background: 'linear-gradient(135deg,#fffbeb,#fef9c3)', border: '1px solid #fde68a', borderLeft: '4px solid #f59e0b', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: '1px' }} />
                <div>
                    <p style={{ fontSize: '13px', color: '#92400e', fontWeight: 700, marginBottom: '3px' }}>
                        {isLapangan ? 'Panduan Survei Kebutuhan Volume' : 'Tugas Tim Lapangan: Survei Kebutuhan Volume'}
                    </p>
                    <p style={{ fontSize: '12px', color: '#92400e', lineHeight: 1.6 }}>
                        Kunjungi lokasi proyek, estimasi kebutuhan volume beton, foto kondisi lokasi sebagai bukti, lalu isi form dan klik "Selesai Survei".
                    </p>
                </div>
            </div>

            {/* Empty state */}
            {orders.length === 0 ? (
                <Panel>
                    <div style={{ padding: '64px', textAlign: 'center' }}>
                        <CheckCircle2 size={48} color="#10b981" style={{ margin: '0 auto 16px' }} />
                        <p style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                            {isLapangan ? 'Tidak Ada Tugas Survei' : 'Semua Survei Selesai'}
                        </p>
                        <p style={{ fontSize: '13px', color: '#94a3b8' }}>
                            {isLapangan ? 'Anda belum mendapat penugasan survei saat ini.' : 'Tidak ada pesanan yang perlu disurvei.'}
                        </p>
                    </div>
                </Panel>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '16px' }}>
                    {orders.map(order => {
                        const f = getForm(order.id);
                        const isSubmitting = submitting === order.id;
                        return (
                            <Panel key={order.id} style={{ borderLeft: '3px solid #f59e0b' }}>
                                {/* Card header */}
                                <div style={{ padding: '16px 18px', borderBottom: '1px solid #f1f5f9', background: '#fffbeb' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                                        <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#d97706' }}>{order.id}</span>
                                        <span style={{ fontSize: '10px', fontWeight: 800, background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626', borderRadius: '100px', padding: '2px 8px', animation: 'pulse 2s infinite' }}>● Perlu Survei</span>
                                    </div>
                                    <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#0f172a', marginBottom: '2px' }}>{order.nama_proyek}</h3>
                                    <p style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>{order.nama_pelanggan}</p>
                                </div>

                                <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {/* Lokasi */}
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                                        <MapPin size={14} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />
                                        <div>
                                            <div style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>{order.nama_lokasi || 'Lokasi tidak diset'}</div>
                                            {order.alamat_lengkap && <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>{order.alamat_lengkap}</div>}
                                        </div>
                                    </div>

                                    {/* Detail order */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', background: '#f8fafc', borderRadius: '10px', padding: '10px 12px' }}>
                                        {[
                                            { label: 'Mutu', value: order.kode_mutu, color: '#d97706' },
                                            { label: 'Vol. Awal', value: order.volume_m3 ? `${order.volume_m3} m³` : '—', color: '#f59e0b' },
                                            { label: 'Bayar', value: order.metode_bayar === 'termin' ? 'Termin' : 'Tunai' },
                                        ].map(item => (
                                            <div key={item.label}>
                                                <div style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '2px' }}>{item.label}</div>
                                                <div style={{ fontSize: '13px', fontWeight: 900, color: item.color || '#0f172a' }}>{item.value}</div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Info penugasan */}
                                    {order.petugas_survei && (
                                        <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '8px 12px', fontSize: '11px' }}>
                                            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                                                <div>
                                                    <div style={{ fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', fontSize: '9px', marginBottom: '2px' }}>Petugas</div>
                                                    <div style={{ fontWeight: 800, color: '#166534', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                        <User size={10} /> {order.petugas_survei}
                                                    </div>
                                                </div>
                                                {order.jadwal_survei && (
                                                    <div>
                                                        <div style={{ fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', fontSize: '9px', marginBottom: '2px' }}>Jadwal</div>
                                                        <div style={{ fontWeight: 800, color: '#166534', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                            <Clock size={10} />
                                                            {new Date(order.jadwal_survei).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* ── Form Hasil Survei (hanya tim lapangan yg ditugaskan) ── */}
                                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                            <ClipboardList size={12} /> Hasil Survei
                                        </div>

                                        {/* Volume estimasi */}
                                        <div>
                                            <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '5px' }}>
                                                Estimasi Volume (m³) *
                                            </label>
                                            <input type="number" min="0.1" step="0.1"
                                                value={f.volume}
                                                onChange={e => setForm(order.id, { volume: e.target.value })}
                                                placeholder="Misal: 12.5"
                                                style={inputStyle}
                                            />
                                        </div>

                                        {/* Catatan */}
                                        <div>
                                            <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '5px' }}>
                                                Catatan Kondisi Lokasi
                                            </label>
                                            <textarea
                                                value={f.catatan}
                                                onChange={e => setForm(order.id, { catatan: e.target.value })}
                                                placeholder="Akses jalan, kondisi tanah, kendala, dll..."
                                                rows={3}
                                                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.5 }}
                                            />
                                        </div>

                                        {/* Upload foto */}
                                        <div>
                                            <label style={{ display: 'block', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '5px' }}>
                                                Foto Bukti Kunjungan
                                            </label>
                                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', background: f.foto ? '#f0fdf4' : '#f8fafc', border: `1.5px ${f.foto ? 'solid #86efac' : 'dashed #cbd5e1'}`, borderRadius: '10px', cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: f.foto ? '#16a34a' : '#64748b', transition: 'all 0.2s' }}>
                                                <Camera size={14} color={f.foto ? '#16a34a' : '#94a3b8'} />
                                                {f.foto ? `✓ ${f.foto.name}` : 'Pilih / Ambil Foto'}
                                                <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }}
                                                    ref={el => fileRefs.current[order.id] = el}
                                                    onChange={e => { if (e.target.files[0]) setForm(order.id, { foto: e.target.files[0] }); }}
                                                />
                                            </label>
                                        </div>
                                    </div>

                                    {/* Action buttons */}
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                                        <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.alamat_lengkap || order.nama_lokasi || order.nama_proyek)}`}
                                            target="_blank" rel="noreferrer"
                                            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '10px', textDecoration: 'none', fontSize: '12px', fontWeight: 800, color: '#2563eb' }}>
                                            <Navigation size={12} /> Maps
                                        </a>
                                        <button onClick={() => handleSelesaiSurvei(order)}
                                            disabled={isSubmitting}
                                            style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: isSubmitting ? '#e2e8f0' : 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: '10px', padding: '10px', cursor: isSubmitting ? 'not-allowed' : 'pointer', fontSize: '12px', fontWeight: 800, color: isSubmitting ? '#94a3b8' : '#fff', boxShadow: isSubmitting ? 'none' : '0 4px 12px rgba(16,185,129,0.25)', transition: 'all 0.2s' }}
                                            onMouseEnter={e => { if (!isSubmitting) e.currentTarget.style.transform = 'translateY(-1px)'; }}
                                            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                            <CheckCircle2 size={12} />
                                            {isSubmitting ? 'Menyimpan...' : 'Selesai Survei'}
                                        </button>
                                    </div>
                                </div>
                            </Panel>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
