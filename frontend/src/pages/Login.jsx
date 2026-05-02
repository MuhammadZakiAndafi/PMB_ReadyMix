import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import {
    ArrowLeft, ShieldCheck, Lock, User, ArrowRight,
    Eye, EyeOff, AlertCircle, Truck, Building2, Activity
} from 'lucide-react';

export default function Login() {
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [focusedField, setFocusedField] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            const user = await login(formData.username, formData.password);
            if (user.role === 'customer') {
                setError('Akses staff saja. Customer tidak memiliki akun login.');
            } else {
                navigate('/staff/dashboard');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Username atau password salah. Coba lagi.');
        } finally {
            setIsLoading(false);
        }
    };

    const infoCards = [
        { icon: Truck, label: 'Monitor Armada', desc: 'Pantau seluruh unit pengiriman' },
        { icon: Building2, label: 'Kelola Pesanan', desc: 'Manajemen order terpusat' },
        { icon: Activity, label: 'Laporan Real-Time', desc: 'Dashboard analitik lengkap' },
    ];

    return (
        <div style={{
            minHeight: '100vh',
            fontFamily: "'Outfit', sans-serif",
            display: 'flex',
            background: '#f8fafc',
        }}>
            {/* ── LEFT PANEL — Branding (dark contrast) ── */}
            <div className="login-left" style={{
                width: '42%',
                background: 'linear-gradient(160deg, #0f172a 0%, #1e3a6e 100%)',
                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                padding: '48px 56px',
                position: 'relative', overflow: 'hidden',
            }}>
                {/* Background pattern */}
                <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(245,158,11,0.06) 1px, transparent 1px)', backgroundSize: '30px 30px', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', top: '-100px', right: '-100px', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,158,11,0.08), transparent 70%)', pointerEvents: 'none' }} />
                {/* Gold top line */}
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #f59e0b, #d97706, transparent)' }} />

                {/* Logo */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', position: 'relative', zIndex: 1 }}>
                    <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '12px', padding: '10px', display: 'flex', boxShadow: '0 6px 20px rgba(245,158,11,0.3)' }}>
                        <img src="/images/logo.png" alt="Logo" style={{ width: '28px', height: '28px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                    </div>
                    <div>
                        <div style={{ fontSize: '18px', fontWeight: 900, color: '#fff', letterSpacing: '-0.3px', lineHeight: 1 }}>Panca Mulia Beton</div>
                        <div style={{ fontSize: '9px', fontWeight: 700, color: '#f59e0b', letterSpacing: '3px', textTransform: 'uppercase', marginTop: '3px' }}>Enterprise System</div>
                    </div>
                </div>

                {/* Center copy */}
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '100px', padding: '5px 14px', marginBottom: '24px' }}>
                        <ShieldCheck size={12} color="#f59e0b" />
                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#f59e0b', letterSpacing: '2px', textTransform: 'uppercase' }}>Portal Akses Staff</span>
                    </div>
                    <h2 style={{ fontSize: '36px', fontWeight: 900, color: '#fff', letterSpacing: '-1.5px', lineHeight: 1.1, marginBottom: '16px' }}>
                        Selamat Datang,<br />
                        <span style={{ color: '#f59e0b' }}>Tim PMB!</span>
                    </h2>
                    <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.75, maxWidth: '320px', marginBottom: '40px' }}>
                        Masuk ke sistem manajemen enterprise untuk mengelola pesanan, produksi, pengiriman, dan laporan keuangan secara terpadu.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {infoCards.map((card, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px 18px', transition: 'all 0.2s' }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.09)'; e.currentTarget.style.transform = 'translateX(5px)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.transform = 'translateX(0)'; }}
                            >
                                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <card.icon size={17} color="#f59e0b" />
                                </div>
                                <div>
                                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{card.label}</div>
                                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.38)', marginTop: '1px' }}>{card.desc}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.2)', position: 'relative', zIndex: 1 }}>
                    © 2026 PT Panca Mulia Beton. Enterprise v2.0
                </div>
            </div>

            {/* ── RIGHT PANEL — Login Form ── */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', background: '#f8fafc' }}>
                <div style={{ width: '100%', maxWidth: '420px' }}>

                    {/* Back */}
                    <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: '#94a3b8', fontSize: '12px', fontWeight: 600, textDecoration: 'none', letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: '36px', transition: 'color 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.color = '#f59e0b'}
                        onMouseLeave={e => e.currentTarget.style.color = '#94a3b8'}
                    >
                        <ArrowLeft size={14} /> Kembali ke Beranda
                    </Link>

                    {/* Mobile logo */}
                    <div className="login-mobile-logo" style={{ display: 'none', alignItems: 'center', gap: '10px', marginBottom: '28px' }}>
                        <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', borderRadius: '8px', padding: '7px', display: 'flex' }}>
                            <img src="/images/logo.png" alt="Logo" style={{ width: '20px', height: '20px', objectFit: 'contain', filter: 'brightness(0) invert(1)' }} />
                        </div>
                        <span style={{ fontSize: '16px', fontWeight: 900, color: '#0f172a' }}>Panca Mulia Beton</span>
                    </div>

                    {/* Card */}
                    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '24px', padding: '40px', boxShadow: '0 8px 40px rgba(0,0,0,0.07)' }}>
                        <div style={{ marginBottom: '28px' }}>
                            <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '8px' }}>Masuk ke Sistem</h1>
                            <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: 1.6 }}>
                                Gunakan username dan password dari Super Admin.
                            </p>
                        </div>

                        {/* Error */}
                        {error && (
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '13px 15px', marginBottom: '22px', animation: 'shake 0.4s ease' }}>
                                <AlertCircle size={15} color="#ef4444" style={{ flexShrink: 0, marginTop: '1px' }} />
                                <span style={{ fontSize: '13px', color: '#ef4444', fontWeight: 600, lineHeight: 1.5 }}>{error}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            {/* Username */}
                            <div style={{ marginBottom: '18px' }}>
                                <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '1.5px', textTransform: 'uppercase', display: 'block', marginBottom: '9px' }}>Username</label>
                                <div style={{ position: 'relative' }}>
                                    <User size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: focusedField === 'username' ? '#f59e0b' : '#cbd5e1', transition: 'color 0.2s' }} />
                                    <input
                                        required
                                        type="text"
                                        id="login-username"
                                        placeholder="Masukkan username Anda"
                                        autoComplete="username"
                                        value={formData.username}
                                        onChange={e => setFormData({ ...formData, username: e.target.value })}
                                        onFocus={() => setFocusedField('username')}
                                        onBlur={() => setFocusedField('')}
                                        style={{
                                            width: '100%', background: focusedField === 'username' ? '#fff' : '#f8fafc',
                                            border: focusedField === 'username' ? '1.5px solid #f59e0b' : '1.5px solid #e2e8f0',
                                            borderRadius: '10px', padding: '13px 14px 13px 42px',
                                            fontSize: '14px', fontWeight: 600, color: '#0f172a', outline: 'none',
                                            transition: 'all 0.2s', boxSizing: 'border-box',
                                            boxShadow: focusedField === 'username' ? '0 0 0 3px rgba(245,158,11,0.12)' : 'none',
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div style={{ marginBottom: '26px' }}>
                                <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '1.5px', textTransform: 'uppercase', display: 'block', marginBottom: '9px' }}>Password</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: focusedField === 'password' ? '#f59e0b' : '#cbd5e1', transition: 'color 0.2s' }} />
                                    <input
                                        required
                                        type={showPassword ? 'text' : 'password'}
                                        id="login-password"
                                        placeholder="••••••••••"
                                        autoComplete="current-password"
                                        value={formData.password}
                                        onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        onFocus={() => setFocusedField('password')}
                                        onBlur={() => setFocusedField('')}
                                        style={{
                                            width: '100%', background: focusedField === 'password' ? '#fff' : '#f8fafc',
                                            border: focusedField === 'password' ? '1.5px solid #f59e0b' : '1.5px solid #e2e8f0',
                                            borderRadius: '10px', padding: '13px 44px 13px 42px',
                                            fontSize: '14px', fontWeight: 600, color: '#0f172a', outline: 'none',
                                            transition: 'all 0.2s', boxSizing: 'border-box',
                                            boxShadow: focusedField === 'password' ? '0 0 0 3px rgba(245,158,11,0.12)' : 'none',
                                        }}
                                    />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#cbd5e1', padding: '4px', display: 'flex', alignItems: 'center', transition: 'color 0.2s' }}
                                        onMouseEnter={e => e.currentTarget.style.color = '#f59e0b'}
                                        onMouseLeave={e => e.currentTarget.style.color = '#cbd5e1'}
                                    >
                                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                    </button>
                                </div>
                            </div>

                            {/* Submit */}
                            <button type="submit" disabled={isLoading} style={{
                                width: '100%',
                                background: isLoading ? '#e2e8f0' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                                color: isLoading ? '#94a3b8' : '#0f172a',
                                fontWeight: 800, fontSize: '13px', letterSpacing: '1px', textTransform: 'uppercase',
                                padding: '15px', borderRadius: '10px', border: 'none',
                                cursor: isLoading ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                boxShadow: isLoading ? 'none' : '0 6px 20px rgba(245,158,11,0.3)',
                                transition: 'all 0.2s',
                            }}
                                onMouseEnter={e => { if (!isLoading) { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 10px 28px rgba(245,158,11,0.4)'; } }}
                                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = isLoading ? 'none' : '0 6px 20px rgba(245,158,11,0.3)'; }}
                            >
                                {isLoading ? (
                                    <><div style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid #cbd5e1', borderTopColor: '#64748b', animation: 'spin 0.8s linear infinite' }} /> Memverifikasi...</>
                                ) : (
                                    <>Masuk ke Sistem <ArrowRight size={15} /></>
                                )}
                            </button>
                        </form>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '22px 0' }}>
                            <div style={{ flex: 1, height: '1px', background: '#f1f5f9' }} />
                            <span style={{ fontSize: '11px', color: '#cbd5e1', letterSpacing: '1px' }}>INFO</span>
                            <div style={{ flex: 1, height: '1px', background: '#f1f5f9' }} />
                        </div>

                        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '13px 15px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                            <ShieldCheck size={14} color="#3b82f6" style={{ flexShrink: 0, marginTop: '1px' }} />
                            <p style={{ fontSize: '12px', color: '#475569', lineHeight: 1.6, margin: 0 }}>
                                Halaman ini khusus untuk <strong style={{ color: '#0f172a' }}>Staff PT PMB</strong>. Customer tidak memiliki akun — gunakan <strong style={{ color: '#d97706' }}>Order ID</strong> di beranda untuk cek pesanan.
                            </p>
                        </div>
                    </div>

                    <p style={{ textAlign: 'center', fontSize: '12px', color: '#94a3b8', marginTop: '20px' }}>
                        Lupa password?{' '}
                        <span style={{ color: '#f59e0b', cursor: 'pointer', fontWeight: 700 }}>Hubungi Super Admin</span>
                    </p>
                </div>
            </div>

            <style>{`
                @keyframes spin { to{transform:rotate(360deg)} }
                @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-6px)} 75%{transform:translateX(6px)} }
                * { box-sizing: border-box; }
                input::placeholder { color: #cbd5e1 !important; }
                @media(max-width:768px){ .login-left{display:none!important} .login-mobile-logo{display:flex!important} }
            `}</style>
        </div>
    );
}
