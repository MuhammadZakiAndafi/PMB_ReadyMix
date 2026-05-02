import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import {
    ArrowLeft, Building2, FileText, MapPin, ChevronRight,
    Clock, Truck, CheckCircle2, XCircle, AlertCircle,
    RefreshCw, Receipt, Search, UploadCloud
} from 'lucide-react';
import Swal from 'sweetalert2';

// ── Status helper ─────────────────────────────────────────────────────────────
const getStatusStyle = (status) => {
    const map = {
        menunggu_survei:      { bg: '#f5f3ff', border: '#c4b5fd', text: '#7c3aed', label: 'Menunggu Survei'     },
        menunggu_pembayaran:  { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu Pembayaran' },
        review_pembayaran:    { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Diverifikasi'        },
        antrian_produksi:     { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Antrean Produksi'    },
        sedang_produksi:      { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Sedang Diproduksi'   },
        sedang_kirim:         { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Sedang Dikirim'      },
        menunggu_pelunasan:   { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu Pelunasan'  },
        review_pelunasan:     { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Verifikasi Pelunasan'},
        selesai:              { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Selesai'             },
        dibatalkan:           { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626', label: 'Dibatalkan'          },
    };
    return map[status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#475569', label: status?.replace(/_/g, ' ') || '-' };
};

const getTagihanStyle = (status) => {
    const map = {
        menunggu_pembayaran: { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu Pembayaran' },
        review_pembayaran:   { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Sedang Diverifikasi' },
        lunas:               { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Lunas'               },
        dibatalkan:          { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626', label: 'Dibatalkan'          },
    };
    return map[status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#475569', label: status || '-' };
};

const fmt = (n) => parseFloat(n || 0).toLocaleString('id-ID');
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

// ── Main Component ─────────────────────────────────────────────────────────────
export default function CompanyTrackingPortal() {
    const { npwp } = useParams();
    const navigate  = useNavigate();

    const [data, setData]       = useState(null);   // { pelanggan, orders, tagihanKolektif }
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState('');

    const fetchData = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await api.get(`/pesanan/publik/by-npwp/${npwp}`);
            setData(res.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal memuat data. Coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    const handleUploadKolektif = async (tk) => {
        if (tk.status !== 'menunggu_pembayaran') return;

        const { value: file } = await Swal.fire({
            title: 'Upload Bukti Pembayaran',
            text: `Tagihan ${tk.nomor_invoice} sejumlah Rp ${fmt(tk.grand_total)}`,
            input: 'file',
            inputAttributes: {
                'accept': 'image/*,application/pdf',
                'aria-label': 'Pilih dokumen bukti pembayaran'
            },
            showCancelButton: true,
            confirmButtonText: 'Upload Bukti',
            confirmButtonColor: '#10b981',
            cancelButtonText: 'Batal'
        });

        if (!file) return;

        const formData = new FormData();
        formData.append('bukti_bayar', file);

        try {
            Swal.fire({ title: 'Mengunggah...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
            await api.put(`/tagihan-kolektif/publik/${tk.nomor_kolektif}/bayar`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            Swal.fire('Berhasil!', 'Bukti pembayaran tagihan kolektif berhasil diunggah dan sedang direview.', 'success');
            fetchData();
        } catch (error) {
            Swal.fire('Gagal', error.response?.data?.message || 'Terjadi kesalahan saat mengunggah', 'error');
        }
    };

    useEffect(() => { fetchData(); }, [npwp]);

    return (
        <div style={{ minHeight: '100vh', background: '#f1f5f9', fontFamily: "'Outfit', sans-serif" }}>

            {/* ── Navbar ── */}
            <nav style={{
                background: '#fff', borderBottom: '1px solid #e2e8f0',
                height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0 clamp(16px, 4vw, 48px)', position: 'sticky', top: 0, zIndex: 50,
                boxShadow: '0 1px 12px rgba(0,0,0,0.05)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Link to="/" style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: '34px', height: '34px', borderRadius: '8px',
                        background: '#f1f5f9', border: '1px solid #e2e8f0',
                        color: '#64748b', textDecoration: 'none', transition: 'all 0.2s',
                    }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(245,158,11,0.08)'; e.currentTarget.style.color = '#f59e0b'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#64748b'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                    >
                        <ArrowLeft size={15} />
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                        <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '8px', padding: '6px', display: 'flex' }}>
                            <img src="/images/logo.png" alt="PMB" style={{ width: '18px', height: '18px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                        </div>
                        <div>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>Panca Mulia Beton</div>
                            <div style={{ fontSize: '10px', color: '#7c3aed', fontWeight: 700, letterSpacing: '0.5px', marginTop: '1px' }}>Portal Tracking Perusahaan</div>
                        </div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 0 3px rgba(16,185,129,0.15)' }} />
                    <span style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Live</span>
                </div>
            </nav>

            {/* ── Content ── */}
            <div style={{ maxWidth: '860px', margin: '0 auto', padding: '32px clamp(16px, 4vw, 32px) 64px' }}>

                {/* Loading */}
                {loading && (
                    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
                        <p style={{ fontSize: '14px', color: '#94a3b8', fontWeight: 600 }}>Memuat data perusahaan...</p>
                    </div>
                )}

                {/* Error */}
                {!loading && error && (
                    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                        <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: '#fef2f2', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                            <AlertCircle size={26} color="#dc2626" />
                        </div>
                        <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>Data Tidak Ditemukan</h2>
                        <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px', lineHeight: 1.6 }}>{error}</p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            <button onClick={fetchData} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#0f172a', fontWeight: 800, fontSize: '13px', padding: '10px 20px', borderRadius: '10px', border: 'none', cursor: 'pointer' }}>
                                <RefreshCw size={14} /> Coba Lagi
                            </button>
                            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#f1f5f9', color: '#475569', fontWeight: 700, fontSize: '13px', padding: '10px 20px', borderRadius: '10px', border: '1px solid #e2e8f0', textDecoration: 'none' }}>
                                <ArrowLeft size={14} /> Kembali
                            </Link>
                        </div>
                    </div>
                )}

                {/* Data */}
                {!loading && !error && data && (
                    <>
                        {/* Header Info Perusahaan */}
                        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px 24px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'rgba(124,58,237,0.08)', border: '1px solid #c4b5fd', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <Building2 size={20} color="#7c3aed" />
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.3px' }}>{data.pelanggan.perusahaan || data.pelanggan.nama}</div>
                                {data.pelanggan.perusahaan && <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>a.n. {data.pelanggan.nama}</div>}
                            </div>
                            <div style={{ display: 'flex', gap: '16px', flexShrink: 0 }}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '20px', fontWeight: 900, color: '#f59e0b' }}>{data.orders.length}</div>
                                    <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Pesanan</div>
                                </div>
                                <div style={{ width: '1px', background: '#e2e8f0' }} />
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '20px', fontWeight: 900, color: '#7c3aed' }}>{data.tagihanKolektif.length}</div>
                                    <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Tagihan</div>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: data.tagihanKolektif.length > 0 ? '1fr 1fr' : '1fr', gap: '20px', alignItems: 'start' }} className="portal-grid">

                            {/* ── CARD: DAFTAR PESANAN ── */}
                            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                                {/* Card Header */}
                                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Truck size={15} color="#d97706" />
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>Daftar Pesanan</div>
                                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>{data.orders.length} order ditemukan</div>
                                    </div>
                                </div>

                                {/* Order List */}
                                <div>
                                    {data.orders.length === 0 ? (
                                        <div style={{ padding: '32px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
                                            Belum ada pesanan.
                                        </div>
                                    ) : data.orders.map((order, idx) => {
                                        const st = getStatusStyle(order.status);
                                        return (
                                            <div
                                                key={order.id}
                                                onClick={() => navigate(`/track/${order.id}`)}
                                                style={{
                                                    padding: '14px 20px', cursor: 'pointer', transition: 'background 0.15s',
                                                    borderBottom: idx < data.orders.length - 1 ? '1px solid #f1f5f9' : 'none',
                                                    display: 'flex', alignItems: 'center', gap: '12px',
                                                }}
                                                onMouseEnter={e => e.currentTarget.style.background = '#fafafa'}
                                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                            >
                                                {/* Status dot */}
                                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: st.text, flexShrink: 0 }} />
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#f59e0b', marginBottom: '2px' }}>{order.id}</div>
                                                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{order.nama_proyek || '—'}</div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '3px', fontSize: '11px', color: '#94a3b8' }}>
                                                        <MapPin size={9} />
                                                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{order.nama_lokasi || '—'}</span>
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                                    <span style={{ fontSize: '10px', fontWeight: 700, background: st.bg, border: `1px solid ${st.border}`, color: st.text, borderRadius: '100px', padding: '3px 9px', display: 'inline-block', marginBottom: '4px' }}>{st.label}</span>
                                                    <div style={{ fontSize: '11px', color: '#94a3b8' }}>{fmtDate(order.dibuat_pada)}</div>
                                                </div>
                                                <ChevronRight size={14} color="#cbd5e1" style={{ flexShrink: 0 }} />
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* ── CARD: TAGIHAN KOLEKTIF (hanya muncul jika ada) ── */}
                            {data.tagihanKolektif.length > 0 && (
                                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
                                    {/* Card Header */}
                                    <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(124,58,237,0.08)', border: '1px solid #c4b5fd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Receipt size={15} color="#7c3aed" />
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>Tagihan Kolektif</div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>{data.tagihanKolektif.length} invoice ditemukan</div>
                                        </div>
                                    </div>

                                    {/* Tagihan List */}
                                    <div>
                                        {data.tagihanKolektif.map((tk, idx) => {
                                            const st = getTagihanStyle(tk.status);
                                            const relatedOrders = data.orders.filter(o => o.nomor_kolektif === tk.nomor_kolektif);
                                            return (
                                                <div key={tk.nomor_kolektif} style={{
                                                    padding: '16px 20px',
                                                    borderBottom: idx < data.tagihanKolektif.length - 1 ? '1px solid #f1f5f9' : 'none',
                                                }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                                        <div>
                                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{tk.nomor_invoice}</div>
                                                            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{tk.periode_bulan || fmtDate(tk.dibuat_pada)}</div>
                                                        </div>
                                                        <span style={{ fontSize: '10px', fontWeight: 700, background: st.bg, border: `1px solid ${st.border}`, color: st.text, borderRadius: '100px', padding: '3px 9px' }}>{st.label}</span>
                                                    </div>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px dashed #e2e8f0' }}>
                                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                            <span style={{ fontSize: '11px', color: '#64748b', marginBottom: '2px' }}>Total Tagihan</span>
                                                            <span style={{ fontSize: '15px', fontWeight: 900, color: '#7c3aed' }}>Rp {fmt(tk.grand_total)}</span>
                                                        </div>
                                                        
                                                        {tk.status === 'menunggu_pembayaran' && (
                                                            <button 
                                                                onClick={() => handleUploadKolektif(tk)}
                                                                style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', fontSize: '11px', fontWeight: 800, padding: '7px 12px', borderRadius: '8px', border: 'none', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 6px rgba(16,185,129,0.2)' }}
                                                                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                                                                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                                                            >
                                                                <UploadCloud size={14} /> Upload Bukti
                                                            </button>
                                                        )}
                                                    </div>

                                                    {/* Info Pembayaran (Rekening) */}
                                                    {tk.status === 'menunggu_pembayaran' && (
                                                        <div style={{ marginTop: '16px', padding: '14px', background: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                                                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#1d4ed8', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Instruksi Pembayaran</div>
                                                            <p style={{ fontSize: '12px', color: '#1e3a8a', marginBottom: '10px', lineHeight: 1.5 }}>
                                                                Silakan lakukan pembayaran sebesar <strong style={{ color: '#0f172a' }}>Rp {fmt(tk.grand_total)}</strong> ke salah satu rekening operasional berikut:
                                                            </p>
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                                <div style={{ background: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #dbeafe', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                    <div>
                                                                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>Bank BCA</div>
                                                                        <div style={{ fontSize: '11px', color: '#64748b' }}>a.n. PT Panca Mulia Beton</div>
                                                                    </div>
                                                                    <div style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: 900, color: '#2563eb', letterSpacing: '1px' }}>8834-556-778</div>
                                                                </div>
                                                                <div style={{ background: '#fff', padding: '10px', borderRadius: '6px', border: '1px solid #dbeafe', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                    <div>
                                                                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>Bank Mandiri</div>
                                                                        <div style={{ fontSize: '11px', color: '#64748b' }}>a.n. PT Panca Mulia Beton</div>
                                                                    </div>
                                                                    <div style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: 900, color: '#2563eb', letterSpacing: '1px' }}>123-00-9988776-5</div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Daftar Pesanan yang termasuk ke dalam Tagihan ini */}
                                                    {relatedOrders.length > 0 && (
                                                        <div style={{ marginTop: '16px', padding: '12px', background: '#fafafa', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                                                            <div style={{ fontSize: '11px', fontWeight: 800, color: '#475569', marginBottom: '8px', textTransform: 'uppercase' }}>Rincian Pesanan ({relatedOrders.length})</div>
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                                {relatedOrders.map(ro => (
                                                                    <div key={ro.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                                                                        <div>
                                                                            <span style={{ fontWeight: 700, color: '#3b82f6' }}>{ro.id}</span>
                                                                            <span style={{ color: '#64748b', marginLeft: '6px' }}>({ro.volume_m3} m³)</span>
                                                                        </div>
                                                                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                                                                            Rp {fmt((parseFloat(ro.dpp || 0) + parseFloat(ro.ppn || 0)) || (parseFloat(ro.harga_snapshot_per_m3 || 0) * parseFloat(ro.volume_m3 || 0) * 1.11))}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Klik order hint */}
                        <p style={{ textAlign: 'center', fontSize: '12px', color: '#94a3b8', marginTop: '20px' }}>
                            Klik pesanan untuk melihat detail & status tracking lengkap
                        </p>
                    </>
                )}
            </div>

            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
                @media (max-width: 640px) { .portal-grid { grid-template-columns: 1fr !important; } }
            `}</style>
        </div>
    );
}
