import React, { useState, useContext, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../utils/api';
import {
    Truck, ShieldCheck, Clock, MapPin, Phone, Mail,
    CheckCircle2, Building2, Search,
    Activity, ChevronRight, FileText, Award, ArrowUpRight
} from 'lucide-react';

function useCounter(target, duration = 2000, start = false) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (!start) return;
        let startTime = null;
        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * target));
            if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
    }, [target, duration, start]);
    return count;
}

const stats = [
    { value: 500, suffix: '+', label: 'Proyek Selesai', icon: Building2 },
    { value: 50, suffix: '+', label: 'Unit Armada', icon: Truck },
    { value: 15, suffix: ' Thn', label: 'Pengalaman', icon: Award },
    { value: 99, suffix: '%', label: 'On-Time Delivery', icon: Clock },
];

function StatItem({ stat, visible }) {
    const count = useCounter(stat.value, 2000, visible);
    return (
        <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
                <stat.icon size={22} color="rgba(255,255,255,0.6)" />
            </div>
            <div style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: 900, color: '#fff', lineHeight: 1 }}>
                {count}{stat.suffix}
            </div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.65)', letterSpacing: '1px', textTransform: 'uppercase', marginTop: '6px' }}>
                {stat.label}
            </div>
        </div>
    );
}

const features = [
    { icon: Truck, title: 'Armada Mixer Modern', desc: 'Lebih dari 50 unit armada mixer siap mendistribusikan kebutuhan beton Anda tepat waktu ke seluruh wilayah operasional.', color: '#f59e0b' },
    { icon: ShieldCheck, title: 'Standar Mutu SNI', desc: 'Proses produksi diawasi ketat oleh tim laboratorium untuk menjamin kualitas beton sesuai standar SNI dan spesifikasi proyek.', color: '#3b82f6' },
    { icon: Activity, title: 'Tracking Real-Time', desc: 'Pantau status dan posisi pengiriman beton secara langsung melalui sistem monitoring terpadu dengan update otomatis.', color: '#10b981' },
];

const steps = [
    { num: '01', title: 'Hubungi Admin', desc: 'Hubungi tim Admin Sales kami via telepon atau WhatsApp untuk membuat pesanan beton.' },
    { num: '02', title: 'Terima Order ID', desc: 'Admin akan memberikan Order ID unik (contoh: ORD-20240315-0001) via WhatsApp.' },
    { num: '03', title: 'Cek Status', desc: 'Masukkan Order ID di kolom pencarian untuk memantau proses pesanan secara real-time.' },
    { num: '04', title: 'Upload Bukti', desc: 'Upload bukti pembayaran langsung dari halaman order tanpa perlu datang ke kantor.' },
];

export default function Home() {
    const [identifier, setIdentifier] = useState('');
    const [inputFocused, setInputFocused] = useState(false);
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const [myOrders, setMyOrders] = useState([]);
    const [statsVisible, setStatsVisible] = useState(false);
    const statsRef = useRef(null);

    useEffect(() => {
        if (user && user.role === 'customer') {
            api.get('/portal/orders').then(res => setMyOrders(res.data || [])).catch(() => { });
        }
    }, [user]);

    useEffect(() => {
        const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setStatsVisible(true); }, { threshold: 0.3 });
        if (statsRef.current) observer.observe(statsRef.current);
        return () => observer.disconnect();
    }, []);

    const [isSearching, setIsSearching] = useState(false);
    const [inputError, setInputError] = useState('');

    // Deteksi apakah input adalah NPWP (angka 15-16 digit, bisa ada titik/strip)
    const isNpwpInput = (val) => {
        const cleaned = val.replace(/[.\-\s]/g, '');
        return /^\d{15,16}$/.test(cleaned);
    };

    // Deteksi apakah input adalah Order ID (dengan atau tanpa awalan ORD-)
    const isOrderId = (val) => {
        const v = val.trim().toUpperCase();
        return /^ORD-\d{8}-\d{4}$/.test(v) || /^\d{8}-\d{4}$/.test(v);
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        const val = identifier.trim();
        if (!val) return;
        setInputError('');

        // 1. Order ID → langsung ke halaman tracking
        if (isOrderId(val)) {
            let finalId = val.toUpperCase();
            if (!finalId.startsWith('ORD-')) finalId = 'ORD-' + finalId;
            navigate(`/track/${finalId}`);
            return;
        }

        // 2. NPWP → navigate ke halaman Company Tracking Portal
        if (isNpwpInput(val)) {
            const cleaned = val.replace(/[.\-\s]/g, '');
            navigate(`/track/company/${cleaned}`);
            return;
        }

        // 3. Format tidak dikenal
        setInputError('Format tidak dikenal. Masukkan Order ID (ORD-...) atau NPWP perusahaan (15 digit).');
    };

    return (
        <div style={{ fontFamily: "'Outfit', sans-serif", background: '#f8fafc', overflowX: 'hidden' }}>

            {/* ── NAV ── */}
            <nav style={{
                background: '#fff',
                borderBottom: '1px solid #e2e8f0',
                height: '72px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '0 clamp(20px, 5vw, 80px)',
                position: 'sticky', top: 0, zIndex: 50,
                boxShadow: '0 1px 12px rgba(0,0,0,0.06)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '10px', padding: '8px', display: 'flex' }}>
                        <img src="/images/logo.png" alt="Logo" style={{ width: '26px', height: '26px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                    </div>
                    <div>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.3px', lineHeight: 1 }}>Panca Mulia Beton</div>
                        <div style={{ fontSize: '9px', fontWeight: 700, color: '#f59e0b', letterSpacing: '2px', textTransform: 'uppercase', marginTop: '2px' }}>Ready-Mix System</div>
                    </div>
                </div>

                <div className="hidden md:flex" style={{ gap: '32px', alignItems: 'center' }}>
                    {['Armada', 'Mutu Beton', 'Tentang Kami'].map(item => (
                        <a key={item} href="#" style={{ color: '#64748b', fontSize: '13px', fontWeight: 600, textDecoration: 'none', transition: 'color 0.2s' }}
                            onMouseEnter={e => e.target.style.color = '#f59e0b'}
                            onMouseLeave={e => e.target.style.color = '#64748b'}
                        >{item}</a>
                    ))}
                </div>

                <button onClick={() => navigate('/login')} style={{
                    background: '#0f172a', color: '#fff', fontWeight: 700, fontSize: '12px',
                    letterSpacing: '1px', textTransform: 'uppercase', padding: '10px 22px',
                    borderRadius: '8px', border: 'none', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '7px', transition: 'all 0.2s',
                }}
                    onMouseEnter={e => e.currentTarget.style.background = '#f59e0b'}
                    onMouseLeave={e => e.currentTarget.style.background = '#0f172a'}
                >
                    Portal Staff <ArrowUpRight size={14} />
                </button>
            </nav>

            {/* ── HERO ── */}
            <section style={{
                background: 'linear-gradient(160deg, #fff 0%, #fef9ee 40%, #eff6ff 100%)',
                padding: 'clamp(60px, 10vw, 100px) clamp(20px, 5vw, 80px)',
                position: 'relative',
                overflow: 'hidden',
            }}>
                {/* Decorative circles */}
                <div style={{ position: 'absolute', top: '-80px', right: '-80px', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,158,11,0.08), transparent 70%)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', bottom: '-100px', left: '-60px', width: '350px', height: '350px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.06), transparent 70%)', pointerEvents: 'none' }} />

                <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,480px)', gap: '48px', alignItems: 'center' }} className="hero-grid">

                    {/* Left */}
                    <div style={{ animation: 'fadeUp 0.7s ease-out' }}>
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: '8px',
                            background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)',
                            borderRadius: '100px', padding: '5px 14px', marginBottom: '24px',
                        }}>
                            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f59e0b', animation: 'blink 2s infinite' }} />
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#d97706', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
                                PT Panca Mulia Beton · Bukittinggi
                            </span>
                        </div>

                        <h1 style={{
                            fontSize: 'clamp(36px, 5vw, 64px)', fontWeight: 900, color: '#0f172a',
                            letterSpacing: '-2px', lineHeight: 1.05, marginBottom: '20px',
                        }}>
                            Supplier Beton{' '}
                            <span style={{ color: '#f59e0b' }}>Ready-Mix</span>
                            <br />
                            <span style={{ color: '#475569' }}>Terpercaya</span>
                        </h1>

                        <p style={{ fontSize: '16px', color: '#64748b', lineHeight: 1.75, marginBottom: '36px', maxWidth: '480px' }}>
                            Distribusi beton berkualitas tinggi dengan sistem monitoring real-time dan ketepatan waktu pengiriman terjamin di seluruh wilayah Sumatera Barat.
                        </p>

                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '40px' }}>
                            {['SNI Certified', 'ISO 9001', 'On-Time Guarantee'].map(tag => (
                                <div key={tag} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '100px', padding: '6px 14px', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
                                    <CheckCircle2 size={12} color="#10b981" />
                                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>{tag}</span>
                                </div>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                            <a href="#cek-order" style={{
                                display: 'inline-flex', alignItems: 'center', gap: '8px',
                                background: '#f59e0b', color: '#0f172a', fontWeight: 800,
                                fontSize: '13px', letterSpacing: '0.5px', textTransform: 'uppercase',
                                padding: '13px 26px', borderRadius: '10px', textDecoration: 'none',
                                boxShadow: '0 4px 16px rgba(245,158,11,0.35)', transition: 'all 0.2s',
                            }}
                                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(245,158,11,0.45)'; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(245,158,11,0.35)'; }}
                            >
                                Cek Pesanan Saya <Search size={15} />
                            </a>
                            <a href="tel:+62" style={{
                                display: 'inline-flex', alignItems: 'center', gap: '8px',
                                background: '#fff', color: '#0f172a', fontWeight: 700,
                                fontSize: '13px', letterSpacing: '0.5px', textTransform: 'uppercase',
                                padding: '13px 26px', borderRadius: '10px', textDecoration: 'none',
                                border: '1px solid #e2e8f0', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', transition: 'all 0.2s',
                            }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.transform = 'translateY(0)'; }}
                            >
                                <Phone size={14} /> Hubungi Kami
                            </a>
                        </div>
                    </div>

                    {/* Right — Search Card */}
                    <div id="cek-order" style={{ animation: 'fadeUp 0.7s ease-out 0.15s both' }}>
                        <div style={{
                            background: '#fff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '24px',
                            padding: '36px',
                            boxShadow: '0 20px 60px rgba(0,0,0,0.08)',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                                <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '10px', padding: '10px', display: 'flex' }}>
                                    <Search size={18} color="#fff" />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.3px' }}>Cek Status Pesanan</h3>
                                    <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>Pantau progres pengiriman secara instan</p>
                                </div>
                            </div>

                            <div style={{ height: '1px', background: '#f1f5f9', margin: '20px 0' }} />

                            <form onSubmit={handleSearch}>
                                <label style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', letterSpacing: '2px', textTransform: 'uppercase', display: 'block', marginBottom: '10px' }}>
                                    Order ID atau NPWP Perusahaan
                                </label>
                                <div style={{ position: 'relative', marginBottom: '14px' }}>
                                    <Search size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: inputFocused ? '#f59e0b' : '#cbd5e1', transition: 'color 0.2s' }} />
                                    <input
                                        type="text"
                                        placeholder="ORD-20240315-0001  atau  12.345.678.9-012.000"
                                        value={identifier}
                                        onChange={e => { setIdentifier(e.target.value); setInputError(''); }}
                                        onFocus={() => setInputFocused(true)}
                                        onBlur={() => setInputFocused(false)}
                                        style={{
                                            width: '100%', background: '#f8fafc',
                                            border: inputError ? '1.5px solid #fca5a5' : inputFocused ? '1.5px solid #f59e0b' : '1.5px solid #e2e8f0',
                                            borderRadius: '10px', padding: '13px 14px 13px 42px',
                                            fontSize: '14px', fontWeight: 600, color: '#0f172a', outline: 'none',
                                            transition: 'all 0.2s', boxSizing: 'border-box',
                                            boxShadow: inputFocused ? '0 0 0 3px rgba(245,158,11,0.12)' : 'none',
                                        }}
                                    />
                                </div>

                                {/* Error message */}
                                {inputError && (
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '10px 13px', marginBottom: '12px' }}>
                                        <span style={{ fontSize: '18px', lineHeight: 1 }}>⚠️</span>
                                        <span style={{ fontSize: '12px', color: '#dc2626', lineHeight: 1.6 }}>{inputError}</span>
                                    </div>
                                )}

                                <button type="submit" disabled={isSearching} style={{
                                    width: '100%', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: '#0f172a',
                                    fontWeight: 800, fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase',
                                    padding: '14px', borderRadius: '10px', border: 'none', cursor: isSearching ? 'not-allowed' : 'pointer',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                    boxShadow: '0 6px 20px rgba(245,158,11,0.3)', transition: 'all 0.2s',
                                    opacity: isSearching ? 0.7 : 1
                                }}
                                    onMouseEnter={e => { if (!isSearching) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 10px 28px rgba(245,158,11,0.4)'; } }}
                                    onMouseLeave={e => { if (!isSearching) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(245,158,11,0.3)'; } }}
                                >
                                    {isSearching ? <><div style={{ width: '14px', height: '14px', borderRadius: '50%', border: '2px solid rgba(0,0,0,0.2)', borderTopColor: '#0f172a', animation: 'spin 0.8s linear infinite' }} /> Mencari...</> : <><Search size={16} /> Cek Sekarang</>}
                                </button>
                            </form>

                            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 13px', marginTop: '14px' }}>
                                <span style={{ fontSize: '14px' }}>💡</span>
                                <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0, lineHeight: 1.6 }}>
                                    Masukkan <b style={{ color: '#f59e0b' }}>Order ID</b> (ORD-...) untuk cek satu pesanan,<br />
                                    atau <b style={{ color: '#7c3aed' }}>NPWP</b> perusahaan untuk melihat semua order & tagihan kolektif.
                                </p>
                            </div>

                            <div style={{ height: '1px', background: '#f1f5f9', margin: '20px 0' }} />

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                {[
                                    { icon: FileText, label: 'Invoice PDF', desc: 'Download otomatis' },
                                    { icon: Truck, label: 'Tracking Truk', desc: 'Update real-time' },
                                    { icon: CheckCircle2, label: 'Status Order', desc: 'Transparan & jelas' },
                                    { icon: Phone, label: 'Kontak Driver', desc: 'Langsung dari HP' },
                                ].map(item => (
                                    <div key={item.label} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <item.icon size={15} color="#f59e0b" />
                                        <div>
                                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#0f172a' }}>{item.label}</div>
                                            <div style={{ fontSize: '10px', color: '#94a3b8' }}>{item.desc}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            {/* ── STATS (still dark — contrast strip) ── */}
            <section ref={statsRef} style={{
                background: 'linear-gradient(135deg, #0f172a, #1e3a6e)',
                padding: '64px clamp(20px, 5vw, 80px)',
                position: 'relative', overflow: 'hidden',
            }}>
                <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(45deg, transparent, transparent 40px, rgba(245,158,11,0.03) 40px, rgba(245,158,11,0.03) 80px)', pointerEvents: 'none' }} />
                <div style={{ maxWidth: '1000px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '32px', textAlign: 'center' }} className="stats-grid">
                        {stats.map((stat, i) => <StatItem key={i} stat={stat} visible={statsVisible} />)}
                    </div>
                </div>
            </section>

            {/* ── FEATURES ── */}
            <section style={{ background: '#fff', padding: '90px clamp(20px, 5vw, 80px)' }}>
                <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
                    <div style={{ textAlign: 'center', marginBottom: '56px' }}>
                        <div style={{ display: 'inline-block', fontSize: '11px', fontWeight: 700, color: '#f59e0b', letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '14px', padding: '4px 14px', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '100px', background: 'rgba(245,158,11,0.06)' }}>
                            Keunggulan Kami
                        </div>
                        <h2 style={{ fontSize: 'clamp(24px, 4vw, 42px)', fontWeight: 900, color: '#0f172a', letterSpacing: '-1px', lineHeight: 1.15 }}>
                            Mengapa Pilih <span style={{ color: '#f59e0b' }}>PMB?</span>
                        </h2>
                        <p style={{ fontSize: '15px', color: '#64748b', marginTop: '14px', maxWidth: '480px', margin: '14px auto 0', lineHeight: 1.7 }}>
                            Komitmen kami terhadap kualitas, ketepatan waktu, dan transparansi menjadi fondasi kepercayaan pelanggan.
                        </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }} className="features-grid">
                        {features.map((f, i) => (
                            <div key={i} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '20px', padding: '36px 28px', transition: 'all 0.3s', cursor: 'default', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = `0 20px 48px rgba(0,0,0,0.1)`; e.currentTarget.style.borderColor = `${f.color}50`; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                            >
                                <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: `${f.color}14`, border: `1px solid ${f.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '22px' }}>
                                    <f.icon size={24} color={f.color} />
                                </div>
                                <h4 style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginBottom: '12px', letterSpacing: '-0.3px' }}>{f.title}</h4>
                                <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.7 }}>{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── HOW IT WORKS ── */}
            <section style={{ background: '#f8fafc', padding: '90px clamp(20px, 5vw, 80px)' }}>
                <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
                    <div style={{ textAlign: 'center', marginBottom: '56px' }}>
                        <div style={{ display: 'inline-block', fontSize: '11px', fontWeight: 700, color: '#3b82f6', letterSpacing: '3px', textTransform: 'uppercase', marginBottom: '14px', padding: '4px 14px', border: '1px solid rgba(59,130,246,0.25)', borderRadius: '100px', background: 'rgba(59,130,246,0.06)' }}>
                            Panduan Order
                        </div>
                        <h2 style={{ fontSize: 'clamp(24px, 4vw, 42px)', fontWeight: 900, color: '#0f172a', letterSpacing: '-1px' }}>
                            Cara Memesan <span style={{ color: '#f59e0b' }}>Sangat Mudah</span>
                        </h2>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', position: 'relative' }} className="steps-grid">
                        {/* connector line */}
                        <div className="hidden lg:block" style={{ position: 'absolute', top: '40px', left: '12.5%', right: '12.5%', height: '2px', background: 'linear-gradient(90deg, #f59e0b, #3b82f6)', opacity: 0.2, zIndex: 0 }} />
                        {steps.map((step, i) => (
                            <div key={i} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '28px 22px', position: 'relative', zIndex: 1, transition: 'all 0.25s', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = '#f59e0b'; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                            >
                                <div style={{ fontSize: '40px', fontWeight: 900, color: '#f59e0b', opacity: 0.2, lineHeight: 1, marginBottom: '16px' }}>{step.num}</div>
                                <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>{step.title}</h4>
                                <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.7 }}>{step.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── CTA BANNER ── */}
            <section style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', padding: '72px clamp(20px, 5vw, 80px)', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(45deg, transparent, transparent 30px, rgba(0,0,0,0.04) 30px, rgba(0,0,0,0.04) 60px)', pointerEvents: 'none' }} />
                <div style={{ maxWidth: '700px', margin: '0 auto', textAlign: 'center', position: 'relative', zIndex: 1 }}>
                    <h2 style={{ fontSize: 'clamp(24px, 4vw, 40px)', fontWeight: 900, color: '#0f172a', letterSpacing: '-1px', marginBottom: '14px' }}>
                        Siap Memulai Proyek Anda?
                    </h2>
                    <p style={{ fontSize: '16px', color: 'rgba(15,23,42,0.65)', marginBottom: '34px', lineHeight: 1.7 }}>
                        Hubungi tim Admin Sales kami sekarang untuk mendapatkan penawaran terbaik dan konsultasi gratis.
                    </p>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <a href="tel:+62" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#0f172a', color: '#fff', fontWeight: 800, fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase', padding: '13px 28px', borderRadius: '10px', textDecoration: 'none', boxShadow: '0 6px 20px rgba(0,0,0,0.25)', transition: 'all 0.2s' }}
                            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                            <Phone size={15} /> Telepon Sekarang
                        </a>
                        <a href="https://wa.me/62" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.25)', border: '1px solid rgba(255,255,255,0.5)', color: '#0f172a', fontWeight: 700, fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase', padding: '13px 28px', borderRadius: '10px', textDecoration: 'none', transition: 'all 0.2s' }}
                            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.4)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.25)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                            WhatsApp Kami
                        </a>
                    </div>
                </div>
            </section>

            {/* ── MY ORDERS ── */}
            {user && user.role === 'customer' && myOrders.length > 0 && (
                <section style={{ background: '#fff', padding: '72px clamp(20px, 5vw, 80px)' }}>
                    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
                        <h2 style={{ fontSize: '22px', fontWeight: 900, color: '#0f172a', marginBottom: '28px', display: 'flex', alignItems: 'center', gap: '12px', letterSpacing: '-0.5px' }}>
                            <div style={{ width: '4px', height: '26px', background: '#f59e0b', borderRadius: '2px' }} /> Proyek Anda Saat Ini
                        </h2>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '18px' }}>
                            {myOrders.map(order => (
                                <div key={order.id} onClick={() => navigate(`/track/${order.id}`)}
                                    style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 12px 30px rgba(0,0,0,0.1)'; e.currentTarget.style.borderColor = '#f59e0b'; }}
                                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
                                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#f59e0b', letterSpacing: '1px', background: 'rgba(245,158,11,0.08)', padding: '3px 10px', borderRadius: '6px' }}>#{order.id}</span>
                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', boxShadow: '0 0 6px #10b981' }} />
                                    </div>
                                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>{order.nama_proyek || order.project_name}</h3>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#94a3b8', fontSize: '12px', marginBottom: '18px' }}>
                                        <MapPin size={11} color="#f59e0b" /> {order.alamat_lengkap || order.nama_lokasi || order.project_location}
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '14px', borderTop: '1px solid #f1f5f9' }}>
                                        <div>
                                            <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px' }}>Status</div>
                                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{order.status.replace(/_/g, ' ')}</div>
                                        </div>
                                        <ChevronRight size={16} color="#cbd5e1" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ── FOOTER ── */}
            <footer style={{ background: '#0f172a', padding: '64px clamp(20px, 5vw, 80px) 36px', borderTop: '4px solid #f59e0b' }}>
                <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: '40px', marginBottom: '40px' }} className="footer-grid">
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                            <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '8px', padding: '6px', display: 'flex' }}>
                                <img src="/images/logo.png" alt="Logo" style={{ width: '20px', height: '20px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                            </div>
                            <span style={{ fontSize: '16px', fontWeight: 900, color: '#fff', letterSpacing: '-0.3px' }}>Panca Mulia Beton</span>
                        </div>
                        <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.7 }}>
                            Supplier beton ready-mix terpercaya di Sumatera Barat dengan pengalaman lebih dari 15 tahun.
                        </p>
                    </div>
                    <div>
                        <h5 style={{ fontSize: '11px', fontWeight: 700, color: '#f59e0b', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '18px' }}>Layanan</h5>
                        {['Beton Ready-Mix', 'Mobil Pompa', 'Konsultasi Proyek', 'Uji Lab'].map(item => (
                            <div key={item} style={{ fontSize: '13px', color: '#64748b', marginBottom: '10px', cursor: 'pointer', transition: 'color 0.2s' }}
                                onMouseEnter={e => e.target.style.color = '#fff'}
                                onMouseLeave={e => e.target.style.color = '#64748b'}
                            >{item}</div>
                        ))}
                    </div>
                    <div>
                        <h5 style={{ fontSize: '11px', fontWeight: 700, color: '#f59e0b', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '18px' }}>Kontak</h5>
                        {[{ icon: Phone, text: '+62 XXX XXXX XXXX' }, { icon: Mail, text: 'info@pmb.co.id' }, { icon: MapPin, text: 'Bukittinggi, Sumbar' }].map(item => (
                            <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                <item.icon size={13} color="#f59e0b" />
                                <span style={{ fontSize: '13px', color: '#64748b' }}>{item.text}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', color: '#475569' }}>© 2026 PT Panca Mulia Beton. Seluruh hak cipta dilindungi.</span>
                    <div style={{ display: 'flex', gap: '20px' }}>
                        {['Privasi', 'Syarat', 'Bantuan'].map(item => (
                            <a key={item} href="#" style={{ fontSize: '12px', color: '#475569', textDecoration: 'none', transition: 'color 0.2s' }}
                                onMouseEnter={e => e.target.style.color = '#f59e0b'}
                                onMouseLeave={e => e.target.style.color = '#475569'}
                            >{item}</a>
                        ))}
                    </div>
                </div>
            </footer>

            <style>{`
                @keyframes fadeUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
                @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.35} }
                @keyframes spin { to{transform:rotate(360deg)} }
                * { box-sizing: border-box; }
                @media(max-width:900px){ .hero-grid{grid-template-columns:1fr!important} .features-grid{grid-template-columns:1fr!important} .steps-grid{grid-template-columns:1fr 1fr!important} .stats-grid{grid-template-columns:1fr 1fr!important} .footer-grid{grid-template-columns:1fr!important} .npwp-grid{grid-template-columns:1fr!important} }
                @media(max-width:500px){ .steps-grid{grid-template-columns:1fr!important} .stats-grid{grid-template-columns:1fr 1fr!important} }
            `}</style>
        </div>
    );
}
