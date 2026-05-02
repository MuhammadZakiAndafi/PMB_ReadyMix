import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import {
    CheckCircle2, Clock, UploadCloud, FileText, Truck,
    ArrowLeft, ArrowRight, Search, MapPin, Copy,
    Activity, ShieldCheck, AlertTriangle, Phone,
    ChevronRight, XCircle, RefreshCw, Building2, CreditCard, Receipt,
    Wallet, Package
} from 'lucide-react';
import { handleViewDocument } from '../utils/documentUtils';

const statusSteps = [
    { id: 'survey',     label: 'Survei',      icon: Search,       desc: 'Penilaian Lokasi' },
    { id: 'payment',    label: 'Pembayaran',   icon: Wallet,       desc: 'Verifikasi Dana' },
    { id: 'antrean',    label: 'Antrean',      icon: Clock,        desc: 'Jadwal Produksi' },
    { id: 'produksi',   label: 'Produksi',     icon: Activity,     desc: 'Batching Beton' },
    { id: 'kirim',      label: 'Dikirim',      icon: Truck,        desc: 'Dalam Perjalanan' },
    { id: 'selesai',    label: 'Selesai',      icon: CheckCircle2, desc: 'Pengecoran Selesai' },
];

const getStatusStyle = (status) => {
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
    return map[status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#475569', label: status?.replace(/_/g,' ') || '-' };
};

// ── Shared Page Shell ────────────────────────────────────────────────────────
function PageShell({ children, orderId, isClientPortal }) {
    return (
        <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: "'Outfit', sans-serif", color: '#0f172a' }}>
            {/* Navbar */}
            <nav style={{
                background: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(12px)',
                borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
                height: '72px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0 clamp(16px, 4vw, 48px)', position: 'sticky', top: 0, zIndex: 100,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <Link to={isClientPortal ? "/portal/dashboard" : "/"} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: '40px', height: '40px', borderRadius: '12px',
                        background: '#fff', border: '1px solid #e2e8f0',
                        color: '#64748b', textDecoration: 'none', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateX(-2px)'; e.currentTarget.style.color = '#f59e0b'; e.currentTarget.style.borderColor = '#fcd34d'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateX(0)'; e.currentTarget.style.color = '#64748b'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                    >
                        <ArrowLeft size={18} />
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '10px', padding: '8px', display: 'flex', boxShadow: '0 4px 12px rgba(245,158,11,0.2)' }}>
                            <img src="/images/logo.png" alt="PMB" style={{ width: '22px', height: '22px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                        </div>
                        <div>
                            <div style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.3px', lineHeight: 1 }}>Panca Mulia Beton</div>
                            {orderId && <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: 800, letterSpacing: '0.5px', marginTop: '3px' }}>TRACKING ID: {orderId}</div>}
                        </div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#f0fdf4', padding: '6px 14px', borderRadius: '100px', border: '1px solid #dcfce7' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 0 3px rgba(16,185,129,0.15)', animation: 'pulse 2s infinite' }} />
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#166534', letterSpacing: '0.8px', textTransform: 'uppercase' }}>Live System</span>
                </div>
            </nav>

            <div style={{ position: 'relative', zIndex: 1, animation: 'fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                {children || null}
            </div>

            <style>{`
                @keyframes spin { to{transform:rotate(360deg)} }
                @keyframes fadeUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
                @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.4} }
                @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(16,185,129, 0.4); } 70% { box-shadow: 0 0 0 10px rgba(16,185,129, 0); } 100% { box-shadow: 0 0 0 0 rgba(16,185,129, 0); } }
                * { box-sizing:border-box; }
                input::placeholder { color:#94a3b8!important; font-weight: 500; }
                @media(max-width:900px){ .track-grid{grid-template-columns:1fr!important} }
                body { background-color: #f8fafc; }
            `}</style>
        </div>
    );
}

// ── Premium card ───────────────────────────────────────────────────────────────
function Card({ children, style = {}, hover = true }) {
    return (
        <div style={{ 
            background: '#fff', 
            border: '1px solid rgba(226, 232, 240, 0.8)', 
            borderRadius: '24px', 
            padding: '32px', 
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)', 
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)', 
            ...style 
        }}
            onMouseEnter={hover ? e => { 
                e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.06)'; 
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; 
            } : undefined}
            onMouseLeave={hover ? e => { 
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.03)'; 
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.8)'; 
            } : undefined}
        >
            {children}
        </div>
    );
}

// ── Shared UI Components ─────────────────────────────────────────────────────
function SectionTitle({ icon: Icon, title }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color="#f59e0b" />
            </div>
            <span style={{ fontSize: '14px', fontWeight: 900, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '1px' }}>{title}</span>
        </div>
    );
}

function InfoItem({ label, value, accent = false }) {
    return (
        <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>{label}</div>
            <div style={{ fontSize: accent ? '18px' : '15px', fontWeight: 900, color: accent ? '#f59e0b' : '#0f172a' }}>{value}</div>
        </div>
    );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function TrackingPortal({ isClientPortal = false }) {
    const { id }   = useParams();
    const navigate = useNavigate();
    const [order, setOrder]                 = useState(null);
    const [loading, setLoading]             = useState(true);
    const [error, setError]                 = useState('');
    const [uploadFile, setUploadFile]       = useState(null);
    const [uploading, setUploading]         = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState(false);
    const [copied, setCopied]               = useState('');
    const [searchId, setSearchId]           = useState('');
    const [searchPhone, setSearchPhone]     = useState('');
    const [historyList, setHistoryList]     = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError]   = useState('');
    const [dragOver, setDragOver]           = useState(false);

    useEffect(() => {
        if (id) fetchOrder();
        else { setOrder(null); setLoading(false); }
    }, [id]);

    const fetchOrder = async () => {
        setLoading(true); setError('');
        try { 
            const res = await api.get(`/pesanan/publik/${id}`); 
            console.log("Tracking Data Response:", res.data);
            if (!res.data || Object.keys(res.data).length === 0) {
                setError('Data pesanan tidak ditemukan atau kosong.');
            } else {
                setOrder(res.data); 
            }
        }
        catch (err) { 
            console.error("Tracking Error:", err);
            setError(err.response?.data?.message || 'Gagal memuat data pesanan.'); 
        }
        finally { setLoading(false); }
    };

    const handleHistorySearch = async (e) => {
        e.preventDefault();
        setHistoryLoading(true); setHistoryError(''); setOrder(null);
        try { const res = await api.get(`/pesanan/publik/riwayat/${searchPhone}`); setHistoryList(res.data); }
        catch (err) { setHistoryError(err.response?.data?.message || 'Tidak ada data untuk nomor ini.'); }
        finally { setHistoryLoading(false); }
    };

    const handleUpload = async (e, type) => {
        e.preventDefault();
        if (!uploadFile) return;
        setUploading(true);
        const formData = new FormData();
        formData.append('document', uploadFile);
        formData.append('jenis', type);
        try {
            await api.post(`/pesanan/publik/${id}/bayar`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setUploadFile(null); setUploadSuccess(true);
            setTimeout(() => setUploadSuccess(false), 3000);
            fetchOrder();
        } catch (err) { console.error(err); }
        finally { setUploading(false); }
    };

    const copyToClipboard = (text, label) => {
        navigator.clipboard.writeText(text).then(() => { setCopied(label); setTimeout(() => setCopied(''), 2000); });
    };

    // Loading
    if (loading) return (
        <PageShell>
            <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
                <p style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8', letterSpacing: '1px', textTransform: 'uppercase' }}>Memuat Data Pesanan...</p>
            </div>
        </PageShell>
    );

    // Search page
    if (!id && historyList.length === 0) return (
        <PageShell>
            <div style={{ minHeight: '85vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
                <div style={{ width: '100%', maxWidth: '450px', animation: 'fadeUp 0.5s ease-out' }}>
                    <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '100px', padding: '4px 14px', marginBottom: '16px' }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f59e0b', animation: 'blink 2s infinite' }} />
                            <span style={{ fontSize: '10px', fontWeight: 700, color: '#d97706', letterSpacing: '1.5px', textTransform: 'uppercase' }}>Pelacakan Pesanan</span>
                        </div>
                        <h1 style={{ fontSize: '28px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '8px' }}>Cek Status Pesanan</h1>
                        <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.7 }}>Masukkan Order ID yang dikirim Admin Sales via WhatsApp.</p>
                    </div>
                    <Card hover={false} style={{ padding: '30px' }}>
                        {/* Order ID search */}
                        <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '2px', textTransform: 'uppercase', display: 'block', marginBottom: '9px' }}>Nomor Order ID</label>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
                            <div style={{ position: 'relative', flex: 1 }}>
                                <Search size={14} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#cbd5e1' }} />
                                <input type="text" placeholder="ORD-20240315-0001" value={searchId} onChange={e => setSearchId(e.target.value)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' && searchId.trim()) {
                                            let finalId = searchId.trim().toUpperCase();
                                            if (/^\d{8}-\d{4}$/.test(finalId)) finalId = 'ORD-' + finalId;
                                            navigate(`/track/${finalId}`);
                                        }
                                    }}
                                    style={{ width: '100%', background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '12px 13px 12px 38px', fontSize: '14px', fontWeight: 600, color: '#0f172a', outline: 'none' }}
                                    onFocus={e => { e.target.style.borderColor = '#f59e0b'; e.target.style.boxShadow = '0 0 0 3px rgba(245,158,11,0.1)'; }}
                                    onBlur={e => { e.target.style.borderColor = '#e2e8f0'; e.target.style.boxShadow = 'none'; }}
                                />
                            </div>
                            <button onClick={() => {
                                if (!searchId.trim()) return;
                                let finalId = searchId.trim().toUpperCase();
                                if (/^\d{8}-\d{4}$/.test(finalId)) finalId = 'ORD-' + finalId;
                                navigate(`/track/${finalId}`);
                            }} style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', border: 'none', borderRadius: '10px', padding: '0 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', boxShadow: '0 4px 12px rgba(245,158,11,0.25)' }}>
                                <ArrowRight size={17} color="#0f172a" />
                            </button>
                        </div>
                    </Card>
                    <p style={{ textAlign: 'center', fontSize: '12px', color: '#94a3b8', marginTop: '16px' }}>Order ID dikirimkan Admin Sales via WhatsApp setelah pesanan dibuat.</p>
                </div>
            </div>
        </PageShell>
    );

    // Error
    if (error) return (
        <PageShell orderId={id} isClientPortal={isClientPortal}>
            <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
                <div style={{ textAlign: 'center', maxWidth: '380px' }}>
                    <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#fef2f2', border: '1px solid #fecaca', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
                        <XCircle size={26} color="#ef4444" />
                    </div>
                    <h2 style={{ fontSize: '20px', fontWeight: 900, color: '#0f172a', marginBottom: '10px' }}>Order Tidak Ditemukan</h2>
                    <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.7, marginBottom: '26px' }}>{error}</p>
                    <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: '#f59e0b', color: '#0f172a', fontWeight: 800, fontSize: '13px', padding: '11px 22px', borderRadius: '10px', textDecoration: 'none', boxShadow: '0 4px 14px rgba(245,158,11,0.3)' }}>
                        <ArrowLeft size={14} /> Kembali
                    </Link>
                </div>
            </div>
        </PageShell>
    );

    // Order detail
    if (!order) return (
        <PageShell orderId={id} isClientPortal={isClientPortal}>
            <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            </div>
        </PageShell>
    );

    const sc            = getStatusStyle(order.status);
    const isFullyPaid   = order.status === 'selesai' || order.status === 'review_pelunasan';
    const isTermin      = order.metode_bayar === 'termin';
    const isTempo       = order.metode_bayar === 'tempo';
    const totalPrice    = parseFloat(order.total_harga || 0) || (parseFloat(order.dpp || 0) + parseFloat(order.ppn || 0)) || 0; 
    const dpAmount      = parseFloat(order.dp_jumlah || 0);
    const remainingAmt  = totalPrice - dpAmount;

    // Hitung status pembayaran berdasarkan array pembayaran DB
    const orderPayments = order.pembayaran || [];
    const isDpPaid      = isTermin && orderPayments.some(p => p.jenis === 'dp' && p.status === 'disetujui');
    const isPelunasanPaid = orderPayments.some(p => ['tunai', 'pelunasan'].includes(p.jenis) && p.status === 'disetujui');

    // Tentukan jenis upload berdasarkan status & metode bayar
    const uploadType = order.status === 'menunggu_pelunasan' ? 'pelunasan'
                     : isTermin ? 'dp'
                     : 'tunai';

    const getStepIndex = (st) => {
        if (st === 'menunggu_survei') return 0;
        if (['menunggu_pembayaran', 'review_pembayaran'].includes(st)) return 1;
        if (st === 'antrian_produksi') return 2;
        if (st === 'sedang_produksi') return 3;
        if (st === 'sedang_kirim') return 4;
        if (['menunggu_pelunasan', 'review_pelunasan', 'menunggu_konfirmasi_selesai', 'selesai'].includes(st)) return 5;
        return -1;
    };
    
    const currentStepIdx = getStepIndex(order.status);
    const isPreAcc      = currentStepIdx === 0;
    const needsPayment  = order.status === 'menunggu_pembayaran' || order.status === 'menunggu_pelunasan';

    return (
        <PageShell orderId={id} isClientPortal={isClientPortal}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px clamp(16px, 3vw, 40px) 80px' }}>

                {/* ── Hero banner ── */}
                <div style={{
                    background: 'linear-gradient(135deg, #fff 0%, #fffbeb 100%)',
                    border: '1px solid #fcd34d',
                    borderTop: '3px solid #f59e0b',
                    borderRadius: '20px', padding: '32px 36px', marginBottom: '24px',
                    boxShadow: '0 4px 20px rgba(245,158,11,0.08)',
                    animation: 'fadeUp 0.5s ease-out',
                    position: 'relative', overflow: 'hidden',
                }}>
                    <div style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '120px', background: 'repeating-linear-gradient(45deg, transparent, transparent 12px, rgba(245,158,11,0.04) 12px, rgba(245,158,11,0.04) 24px)', pointerEvents: 'none' }} />
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', position: 'relative', zIndex: 1 }}>
                        <div>
                            <div style={{ fontSize: '10px', fontWeight: 700, color: '#d97706', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '8px' }}>Detail Pesanan</div>
                            <h1 style={{ fontSize: 'clamp(20px, 3.5vw, 32px)', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '10px', lineHeight: 1.1 }}>{order.nama_proyek}</h1>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#64748b', fontSize: '13px' }}>
                                <MapPin size={13} color="#f59e0b" /> {order.nama_lokasi}
                            </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, background: sc.bg, border: `1px solid ${sc.border}`, color: sc.text, borderRadius: '100px', padding: '5px 14px' }}>{sc.label}</span>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '2px' }}>Mutu & Volume</div>
                                <div style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>{order.kode_mutu || 'Belum ditentukan'} <span style={{ color: '#d97706' }}>{order.volume_m3 ? `· ${order.volume_m3} m³` : ''}</span></div>
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', marginTop: '20px', paddingTop: '18px', borderTop: '1px solid #fde68a' }}>
                        {[
                            { label: 'Order ID',      value: order.id },
                            { label: 'Metode Bayar',  value: isTermin ? 'Termin (DP)' : isTempo ? 'Tempo (B2B)' : 'Tunai' },
                            { label: 'Customer',      value: order.nama_pelanggan || '-' },
                            order.dibuat_pada && { label: 'Tanggal Order', value: new Date(order.dibuat_pada).toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' }) },
                        ].filter(Boolean).map(item => (
                            <div key={item.label}>
                                <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '2px' }}>{item.label}</div>
                                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{item.value}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Main Grid ── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 350px', gap: '32px', alignItems: 'start' }} className="track-grid">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                        {/* Progress timeline */}
                        {!isPreAcc && (
                            <Card hover={false}>
                                <SectionTitle icon={Clock} title="Progress Pesanan" />
                                <div style={{ display: 'flex', position: 'relative', padding: '10px 0 20px', marginBottom: '20px' }}>
                                    {/* Track bg */}
                                    <div style={{ position: 'absolute', top: '22px', left: '8%', right: '8%', height: '3px', background: '#f1f5f9', zIndex: 0, borderRadius: '10px' }} />
                                    {/* Track fill */}
                                    <div style={{ position: 'absolute', top: '22px', left: '8%', height: '3px', background: 'linear-gradient(90deg, #f59e0b, #d97706)', width: currentStepIdx >= 0 ? `${(currentStepIdx / (statusSteps.length - 1)) * 84}%` : '0%', zIndex: 0, transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)', borderRadius: '10px' }} />

                                    {statusSteps.map((step, idx) => {
                                        const isPast   = currentStepIdx > idx;
                                        const isActive = currentStepIdx === idx;
                                        const Icon     = step.icon;
                                        return (
                                            <div key={step.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                                                <div style={{
                                                    width: '46px', height: '46px', borderRadius: '16px',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    transition: 'all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                                                    background: isActive ? '#f59e0b' : isPast ? '#f0fdf4' : '#fff',
                                                    border: isActive ? '2px solid #d97706' : isPast ? '2px solid #10b981' : '2px solid #e2e8f0',
                                                    boxShadow: isActive ? '0 8px 20px rgba(245,158,11,0.25)' : 'none',
                                                    transform: isActive ? 'scale(1.15)' : 'scale(1)',
                                                }}>
                                                    <Icon size={20} color={isActive ? '#0f172a' : isPast ? '#10b981' : '#cbd5e1'} />
                                                </div>
                                                <div style={{ textAlign: 'center', marginTop: '14px' }}>
                                                    <div style={{ fontSize: '12px', fontWeight: 800, color: isActive ? '#0f172a' : isPast ? '#059669' : '#94a3b8' }}>{step.label}</div>
                                                    <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px', fontWeight: 500 }}>{step.desc}</div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Live vehicles */}
                                {order.pengiriman?.truk?.length > 0 && (
                                    <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid #f1f5f9' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 0 4px rgba(16,185,129,0.15)', animation: 'pulse 2s infinite' }} />
                                            <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Pelacakan Armada Mixer</span>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                                            {order.pengiriman.truk.map((v, i) => {
                                                const vStatus = { 
                                                    perjalanan: { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Perjalanan' }, 
                                                    tiba:       { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Tiba di Lokasi' }, 
                                                    selesai:    { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Selesai Bongkar' },
                                                    bongkar:    { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Proses Bongkar' }
                                                }[v.status] || { bg: '#f8fafc', border: '#e2e8f0', text: '#64748b', label: v.status };
                                                return (
                                                    <div key={i} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '16px', transition: 'all 0.3s' }}>
                                                        <div style={{ fontSize: '15px', fontWeight: 900, color: '#0f172a', marginBottom: '2px' }}>{v.no_polisi}</div>
                                                        <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px', fontWeight: 500 }}>{v.nama_pengemudi}</div>
                                                        <span style={{ fontSize: '11px', fontWeight: 800, background: vStatus.bg, border: `1px solid ${vStatus.border}`, color: vStatus.text, borderRadius: '100px', padding: '4px 10px' }}>
                                                            {vStatus.label}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </Card>
                        )}

                        {/* Pre-acc status info */}
                        {isPreAcc && (
                            <div style={{ background: 'linear-gradient(135deg, #fff, #f8fafc)', border: `1px solid ${sc.border}`, borderLeft: `6px solid ${sc.text}`, borderRadius: '24px', padding: '32px', display: 'flex', alignItems: 'flex-start', gap: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
                                <div style={{ width: '52px', height: '52px', borderRadius: '16px', background: `${sc.text}10`, border: `1px solid ${sc.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <Clock size={24} color={sc.text} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a', marginBottom: '8px' }}>
                                        {order.status === 'menunggu_survei'     && 'Tahap Survei Lokasi'}
                                        {order.status === 'menunggu_pembayaran' && 'Menunggu Konfirmasi Pembayaran'}
                                        {order.status === 'review_pembayaran'   && 'Verifikasi Bukti Pembayaran'}
                                    </div>
                                    <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.7, margin: 0 }}>
                                        {order.status === 'menunggu_survei'     && 'Tim Lapangan kami sedang dijadwalkan untuk mengunjungi lokasi Anda guna memastikan akses dan kebutuhan volume beton secara akurat.'}
                                        {order.status === 'menunggu_pembayaran' && 'Silakan lakukan pembayaran sesuai dengan rincian yang tertera. Pesanan akan segera diproses setelah bukti pembayaran kami terima.'}
                                        {order.status === 'review_pembayaran'   && 'Kami sedang mencocokkan bukti pembayaran yang Anda unggah dengan sistem bank kami. Proses ini biasanya memakan waktu 15-30 menit.'}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Documents */}
                        <Card>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '20px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#eff6ff', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <FileText size={22} color="#3b82f6" />
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a', marginBottom: '2px' }}>Dokumen & Invoice</div>
                                        <div style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 500 }}>Invoice PDF, Surat Jalan, & Hasil Laboratorium</div>
                                    </div>
                                </div>
                                <button onClick={() => handleViewDocument(order.id, { role: 'customer' })} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#0f172a', color: '#fff', fontWeight: 800, fontSize: '13px', padding: '12px 24px', borderRadius: '12px', border: 'none', cursor: 'pointer', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#f59e0b'; e.currentTarget.style.color = '#0f172a'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = '#0f172a'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                >
                                    Buka Arsip <ArrowRight size={14} />
                                </button>
                            </div>
                        </Card>

                        {/* History Log */}
                        <Card>
                            <SectionTitle icon={Activity} title="Riwayat Aktivitas" />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                {(!order.log_status || order.log_status.length === 0) ? (
                                    <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8', fontSize: '14px', fontStyle: 'italic' }}>Belum ada riwayat aktivitas pengerjaan.</div>
                                ) : (
                                    order.log_status.map((log, i) => (
                                        <div key={i} style={{ display: 'flex', gap: '20px', position: 'relative' }}>
                                            {i !== (order.log_status.length - 1) && <div style={{ position: 'absolute', top: '24px', left: '11px', width: '2px', bottom: '-24px', background: '#f1f5f9' }} />}
                                            <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: i === 0 ? '#f59e0b' : '#fff', border: `2px solid ${i === 0 ? '#f59e0b' : '#e2e8f0'}`, zIndex: 2, flexShrink: 0, marginTop: '2px' }} />
                                            <div style={{ flex: 1 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                    <span style={{ fontSize: '14px', fontWeight: 900, color: i === 0 ? '#0f172a' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                        {log.status_ke?.replace(/_/g,' ')}
                                                    </span>
                                                    <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>
                                                        {new Date(log.dibuat_pada).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.6 }}>{log.keterangan || 'Sistem memperbarui status pesanan'}</div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </Card>

                        {/* Technical Specs */}
                        <Card>
                            <SectionTitle icon={Package} title="Spesifikasi & Lokasi" />
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '24px' }}>
                                <InfoItem label="Mutu Beton" value={order.kode_mutu || '-'} accent />
                                <InfoItem label="Volume Final" value={order.volume_m3 ? `${order.volume_m3} m³` : '-'} accent />
                                <InfoItem label="Slump Standard" value={order.slump || '12 ± 2 cm'} />
                                <InfoItem label="Layanan Pompa" value={order.perlu_pompa ? 'Truk Pompa Aktif' : 'Tanpa Pompa'} />
                            </div>
                            <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid #f1f5f9' }}>
                                <InfoItem label="Alamat Pengiriman" value={order.nama_lokasi} />
                                <p style={{ fontSize: '14px', color: '#64748b', marginTop: '10px', lineHeight: 1.7 }}>{order.alamat_lengkap}</p>
                            </div>
                        </Card>
                    </div>

                    {/* ── Right column ── */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

                        {/* ── REKAP TAGIHAN KOLEKTIF (khusus tempo B2B) ── */}
                        {isTempo && (
                            <div style={{
                                background: '#fff',
                                border: '1.5px solid #c4b5fd',
                                borderTop: '3px solid #7c3aed',
                                borderRadius: '18px',
                                padding: '24px',
                                boxShadow: '0 4px 18px rgba(124,58,237,0.07)',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                                    <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(124,58,237,0.1)', border: '1px solid #c4b5fd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Building2 size={18} color="#7c3aed" />
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>Rekap Tagihan B2B</div>
                                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '1px' }}>Pembayaran dikelola via Tagihan Kolektif</div>
                                    </div>
                                </div>

                                {order.tagihan_kolektif ? (() => {
                                    const tk = order.tagihan_kolektif;
                                    const tkStatusMap = {
                                        menunggu_pembayaran: { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu Pembayaran' },
                                        review_pembayaran:   { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Sedang Diverifikasi' },
                                        lunas:               { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Lunas' },
                                        dibatalkan:          { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626', label: 'Dibatalkan' },
                                    };
                                    const tkSt = tkStatusMap[tk.status] || { bg: '#f5f3ff', border: '#c4b5fd', text: '#7c3aed', label: tk.status };
                                    return (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            <div style={{ background: '#f5f3ff', border: '1px solid #c4b5fd', borderRadius: '12px', padding: '14px 16px' }}>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#7c3aed', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>Nomor Invoice</div>
                                                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', letterSpacing: '0.5px' }}>{tk.nomor_invoice}</div>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                                                <span style={{ fontSize: '12px', color: '#64748b' }}>Periode</span>
                                                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{tk.periode_bulan || '-'}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                                                <span style={{ fontSize: '12px', color: '#64748b' }}>Total Tagihan</span>
                                                <span style={{ fontSize: '14px', fontWeight: 800, color: '#7c3aed' }}>Rp {parseFloat(tk.grand_total || 0).toLocaleString('id-ID')}</span>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: tkSt.bg, border: `1px solid ${tkSt.border}`, borderRadius: '10px' }}>
                                                <span style={{ fontSize: '12px', color: '#64748b' }}>Status Tagihan</span>
                                                <span style={{ fontSize: '12px', fontWeight: 700, color: tkSt.text }}>{tkSt.label}</span>
                                            </div>
                                            {tk.status === 'lunas' && (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '10px' }}>
                                                    <CheckCircle2 size={15} color="#16a34a" />
                                                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#16a34a' }}>Tagihan kolektif telah dilunasi</span>
                                                </div>
                                            )}
                                            {tk.status !== 'lunas' && (
                                                <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: 1.6, padding: '8px 0 0' }}>
                                                    Pembayaran pesanan ini akan diproses oleh tim keuangan via tagihan kolektif. Hubungi Admin Sales untuk informasi lebih lanjut.
                                                </div>
                                            )}
                                        </div>
                                    );
                                })() : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        <div style={{ background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                                            <div style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '5px' }}>Total Nilai Order</div>
                                            <div style={{ fontSize: '22px', fontWeight: 900, color: '#fff' }}>Rp {totalPrice.toLocaleString('id-ID')}</div>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', background: '#f5f3ff', border: '1px solid #c4b5fd', borderRadius: '12px' }}>
                                            <Receipt size={16} color="#7c3aed" style={{ flexShrink: 0, marginTop: '2px' }} />
                                            <div style={{ fontSize: '12px', color: '#6d28d9', lineHeight: 1.7 }}>
                                                Pesanan ini menggunakan metode <strong>Tempo (B2B)</strong>. Admin Keuangan akan membuat <strong>Tagihan Kolektif</strong> setelah pengiriman selesai. Tidak diperlukan upload bukti bayar individual.
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 12px', background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: '10px' }}>
                                            <span style={{ fontSize: '12px', color: '#92400e' }}>Status Tagihan</span>
                                            <span style={{ fontSize: '12px', fontWeight: 700, color: '#d97706' }}>Belum Ditagihkan</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Financial — hanya tampil untuk non-tempo */}
                        {!isTempo && (
                        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '26px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '18px' }}>Rincian Pembayaran</div>

                            {isFullyPaid ? (
                                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                                    <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#f0fdf4', border: '1px solid #86efac', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                                        <CheckCircle2 size={26} color="#16a34a" />
                                    </div>
                                    <div style={{ fontSize: '17px', fontWeight: 900, color: '#16a34a', marginBottom: '4px' }}>Pembayaran Lunas</div>
                                    <div style={{ fontSize: '12px', color: '#94a3b8' }}>Terima kasih atas kepercayaan Anda</div>
                                </div>
                            ) : (
                                <>
                                    <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '12px', padding: '18px', textAlign: 'center', marginBottom: '16px' }}>
                                        <div style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '5px' }}>Total Nilai Order</div>
                                        <div style={{ fontSize: '24px', fontWeight: 900, color: '#fff', letterSpacing: '-0.5px' }}>Rp {totalPrice.toLocaleString('id-ID')}</div>
                                    </div>

                                    {isTermin && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: isDpPaid ? '#f0fdf4' : '#f8fafc', borderRadius: '10px', border: `1px solid ${isDpPaid ? '#86efac' : '#f1f5f9'}` }}>
                                                <span style={{ fontSize: '12px', color: isDpPaid ? '#16a34a' : '#64748b' }}>DP ({Math.round((dpAmount / totalPrice) * 100)}%)</span>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '13px', fontWeight: 700, color: isDpPaid ? '#16a34a' : '#0f172a', textDecoration: isDpPaid ? 'line-through' : 'none' }}>Rp {dpAmount.toLocaleString('id-ID')}</span>
                                                    {isDpPaid ? (
                                                        <span style={{ fontSize: '10px', fontWeight: 800, color: '#fff', background: '#10b981', padding: '2px 6px', borderRadius: '4px' }}>LUNAS</span>
                                                    ) : (
                                                        <button onClick={() => copyToClipboard(String(dpAmount), 'dp')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: copied === 'dp' ? '#10b981' : '#cbd5e1' }}>
                                                            <Copy size={13} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: isPelunasanPaid ? '#f0fdf4' : '#f8fafc', borderRadius: '10px', border: `1px solid ${isPelunasanPaid ? '#86efac' : '#f1f5f9'}` }}>
                                                <span style={{ fontSize: '12px', color: isPelunasanPaid ? '#16a34a' : '#64748b' }}>Sisa Pelunasan</span>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '13px', fontWeight: 700, color: isPelunasanPaid ? '#16a34a' : '#0f172a', textDecoration: isPelunasanPaid ? 'line-through' : 'none' }}>Rp {remainingAmt.toLocaleString('id-ID')}</span>
                                                    {isPelunasanPaid ? (
                                                        <span style={{ fontSize: '10px', fontWeight: 800, color: '#fff', background: '#10b981', padding: '2px 6px', borderRadius: '4px' }}>LUNAS</span>
                                                    ) : (
                                                        <button onClick={() => copyToClipboard(String(remainingAmt), 'rem')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: copied === 'rem' ? '#10b981' : '#cbd5e1' }}>
                                                            <Copy size={13} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            {order.tenggat_pelunasan && !isPelunasanPaid && (
                                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '100px' }}>
                                                    <span style={{ fontSize: '12px', color: '#64748b' }}>Jatuh Tempo</span>
                                                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#dc2626' }}>{new Date(order.tenggat_pelunasan).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}

                            {!isFullyPaid && (
                                <>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '10px', marginTop: '4px' }}>Rekening Tujuan</div>
                                    {[
                                        { bank: 'BCA', no: '123-456-7890', copy: '1234567890' },
                                        { bank: 'Mandiri', no: '098-765-4321', copy: '0987654321' },
                                    ].map(acc => (
                                        <div key={acc.bank} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px', marginBottom: '8px' }}>
                                            <div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#d97706', letterSpacing: '0.5px', marginBottom: '2px' }}>{acc.bank}</div>
                                                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', letterSpacing: '0.5px' }}>{acc.no}</div>
                                            </div>
                                            <button onClick={() => copyToClipboard(acc.copy, acc.bank)} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: copied === acc.bank ? '#f0fdf4' : '#fff', border: `1px solid ${copied === acc.bank ? '#86efac' : '#e2e8f0'}`, borderRadius: '7px', padding: '6px 10px', cursor: 'pointer', color: copied === acc.bank ? '#16a34a' : '#64748b', fontSize: '11px', fontWeight: 700, transition: 'all 0.2s' }}>
                                                <Copy size={11} /> {copied === acc.bank ? 'Tersalin!' : 'Salin'}
                                            </button>
                                        </div>
                                    ))}
                                </>
                            )}
                        </div>
                        )}

                        {/* Upload — hanya untuk non-tempo */}
                        {needsPayment && !isTempo && (
                            <Card hover={false}>
                                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                                    {order.status === 'pending_pelunasan' ? 'Upload Bukti Pelunasan' : 'Upload Bukti Pembayaran'}
                                </div>
                                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '18px' }}>Format: JPG, PNG, atau PDF. Maks 10 MB.</div>

                                {order.status === 'payment_rejected' && (
                                    <div style={{ marginBottom: '14px', padding: '11px 13px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', display: 'flex', gap: '9px', alignItems: 'flex-start' }}>
                                        <AlertTriangle size={14} color="#ef4444" style={{ flexShrink: 0, marginTop: '1px' }} />
                                        <span style={{ fontSize: '12px', color: '#dc2626', lineHeight: 1.6 }}>Ditolak: {order.payment_rejection_reason || 'Bukti tidak valid'}</span>
                                    </div>
                                )}
                                {uploadSuccess && (
                                    <div style={{ marginBottom: '14px', padding: '11px 13px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '10px', display: 'flex', gap: '9px', alignItems: 'center' }}>
                                        <CheckCircle2 size={14} color="#16a34a" />
                                        <span style={{ fontSize: '12px', color: '#16a34a', fontWeight: 700 }}>Bukti berhasil dikirim! Sedang diproses.</span>
                                    </div>
                                )}

                                <form onSubmit={(e) => handleUpload(e, uploadType)}>
                                    <div
                                        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                                        onDragLeave={() => setDragOver(false)}
                                        onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) setUploadFile(f); }}
                                        style={{ position: 'relative', borderRadius: '12px', padding: '24px 16px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s', border: dragOver ? '2px dashed #f59e0b' : uploadFile ? '2px dashed #86efac' : '2px dashed #e2e8f0', background: dragOver ? 'rgba(245,158,11,0.04)' : uploadFile ? '#f0fdf4' : '#f8fafc', marginBottom: '12px' }}
                                    >
                                        <input type="file" accept="image/*,.pdf" onChange={e => setUploadFile(e.target.files[0])} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', zIndex: 2 }} />
                                        <div style={{ marginBottom: '10px' }}>
                                            {uploadFile ? <CheckCircle2 size={28} color="#16a34a" style={{ margin: '0 auto' }} /> : <UploadCloud size={28} color={dragOver ? '#f59e0b' : '#cbd5e1'} style={{ margin: '0 auto' }} />}
                                        </div>
                                        <div style={{ fontSize: '13px', fontWeight: 600, color: uploadFile ? '#16a34a' : '#64748b' }}>
                                            {uploadFile ? uploadFile.name : 'Klik atau drag & drop file di sini'}
                                        </div>
                                        {!uploadFile && <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '3px' }}>PNG, JPG, PDF hingga 10MB</div>}
                                    </div>

                                    <button type="submit" disabled={!uploadFile || uploading} style={{
                                        width: '100%', padding: '13px',
                                        background: !uploadFile || uploading ? '#f1f5f9' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                                        color: !uploadFile || uploading ? '#94a3b8' : '#0f172a',
                                        fontWeight: 800, fontSize: '13px', letterSpacing: '0.5px', textTransform: 'uppercase',
                                        borderRadius: '10px', border: 'none', cursor: !uploadFile || uploading ? 'not-allowed' : 'pointer',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                        boxShadow: uploadFile && !uploading ? '0 4px 16px rgba(245,158,11,0.25)' : 'none',
                                        transition: 'all 0.2s',
                                    }}>
                                        {uploading ? <><div style={{ width: '14px', height: '14px', borderRadius: '50%', border: '2px solid #cbd5e1', borderTopColor: '#64748b', animation: 'spin 0.8s linear infinite' }} /> Mengirim...</> : <><UploadCloud size={14} /> Kirim Bukti Bayar</>}
                                    </button>
                                </form>
                            </Card>
                        )}

                        {/* Refresh */}
                        <button onClick={fetchOrder} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '11px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', letterSpacing: '0.5px', textTransform: 'uppercase', width: '100%', transition: 'all 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(245,158,11,0.1)'; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#64748b'; e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'; }}
                        >
                            <RefreshCw size={13} /> Refresh Status
                        </button>
                    </div>
                </div>
            </div>
        </PageShell>
    );
}
