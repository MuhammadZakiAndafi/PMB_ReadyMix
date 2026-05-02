import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import {
    Activity, Package, CheckSquare, Clock, TrendingUp, AlertTriangle, Truck,
    DollarSign, ShieldCheck, Users, Boxes, FileText, ArrowRight, Loader2,
    BarChart3, Eye, MapPin, Zap, Droplets, CircleDot,
    BadgeCheck, Receipt, Wallet, ChevronRight, Timer, Plus,
    RefreshCw, ArrowUpRight, CheckCircle2, XCircle, Construction
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────
//  SHARED UTILITIES
// ─────────────────────────────────────────────────────────────
const fmt = (v) => `Rp ${Number(v || 0).toLocaleString('id-ID')}`;
const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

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
    const s = STATUS_MAP[status] || { label: status?.replace(/_/g, ' ') || '-', bg: '#f8fafc', border: '#e2e8f0', text: '#64748b' };
    return (
        <span style={{ fontSize: '11px', fontWeight: 700, background: s.bg, border: `1px solid ${s.border}`, color: s.text, borderRadius: '100px', padding: '3px 10px', whiteSpace: 'nowrap' }}>
            {s.label}
        </span>
    );
}

// ─────────────────────────────────────────────────────────────
//  CARDS
// ─────────────────────────────────────────────────────────────
function Panel({ children, style = {}, hover = true }) {
    return (
        <div
            style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', transition: 'all 0.25s', ...style }}
            onMouseEnter={hover ? e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; } : undefined}
            onMouseLeave={hover ? e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; } : undefined}
        >{children}</div>
    );
}

function PanelHeader({ icon: Icon, title, iconColor = '#f59e0b', children }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: '1px solid #f1f5f9', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: `${iconColor}14`, border: `1px solid ${iconColor}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={16} color={iconColor} />
                </div>
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{title}</span>
            </div>
            {children}
        </div>
    );
}

function StatCard({ icon: Icon, label, value, color = '#f59e0b', sub }) {
    const bgMap = { '#f59e0b': 'rgba(245,158,11,0.08)', '#3b82f6': 'rgba(59,130,246,0.08)', '#10b981': 'rgba(16,185,129,0.08)', '#ef4444': 'rgba(239,68,68,0.08)', '#8b5cf6': 'rgba(139,92,246,0.08)' };
    return (
        <Panel hover>
            <div style={{ padding: '20px 22px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: bgMap[color] || 'rgba(245,158,11,0.08)', border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={20} color={color} />
                </div>
                <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>{label}</div>
                    <div style={{ fontSize: '20px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.3px', lineHeight: 1 }}>{value ?? '—'}</div>
                    {sub && <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>{sub}</div>}
                </div>
            </div>
        </Panel>
    );
}

function EmptyState({ text, sub }) {
    return (
        <div style={{ textAlign: 'center', padding: '36px 20px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                <Package size={22} color="#cbd5e1" />
            </div>
            <p style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>{text}</p>
            {sub && <p style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '4px' }}>{sub}</p>}
        </div>
    );
}

function QuickAction({ icon: Icon, label, to, color = '#f59e0b' }) {
    const navigate = useNavigate();
    return (
        <button onClick={() => navigate(to)} style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px',
            padding: '12px 16px', cursor: 'pointer', width: '100%', textAlign: 'left',
            transition: 'all 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
        }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.background = `${color}06`; e.currentTarget.style.transform = 'translateX(3px)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = '#fff'; e.currentTarget.style.transform = 'translateX(0)'; }}
        >
            <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: `${color}12`, border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={15} color={color} />
            </div>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', flex: 1 }}>{label}</span>
            <ChevronRight size={14} color="#cbd5e1" />
        </button>
    );
}

// ─────────────────────────────────────────────────────────────
//  WELCOME BANNER (shared, light)
// ─────────────────────────────────────────────────────────────
function WelcomeBanner({ title, subtitle, rightSlot, accentColor = '#f59e0b' }) {
    return (
        <div style={{
            background: '#fff',
            borderRadius: '20px', padding: '28px 32px',
            position: 'relative', overflow: 'hidden',
            display: 'flex', flexWrap: 'wrap', alignItems: 'center',
            justifyContent: 'space-between', gap: '20px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
            border: '1px solid #e2e8f0',
        }}>
            {/* Top accent line */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: accentColor }} />
            {/* Dot grid */}
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(#e2e8f0 1px, transparent 1px)', backgroundSize: '24px 24px', pointerEvents: 'none', opacity: 0.5 }} />

            <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: accentColor, letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '10px' }}>
                    {today}
                </div>
                <h1 style={{ fontSize: 'clamp(20px, 3vw, 28px)', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '6px', lineHeight: 1.1 }}>
                    {title}
                </h1>
                <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.6 }}>{subtitle}</p>
            </div>
            {rightSlot && <div style={{ position: 'relative', zIndex: 1 }}>{rightSlot}</div>}
        </div>
    );
}

function MetricChip({ label, value, color = '#f59e0b' }) {
    return (
        <div style={{ textAlign: 'center', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 20px', minWidth: '100px' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: '5px' }}>{label}</div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: color === '#fff' ? '#0f172a' : color }}>{value ?? '—'}</div>
        </div>
    );
}

// ─────────────────────────────────────────────────────────────
//  MAIN
// ─────────────────────────────────────────────────────────────
export default function StaffDashboard() {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchDashboard(); }, []);

    const fetchDashboard = async () => {
        setLoading(true);
        try { const res = await api.get('/dashboard'); setData(res.data); }
        catch (e) { console.error('Dashboard fetch error:', e); }
        finally { setLoading(false); }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '14px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ fontSize: '12px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1.5px' }}>Memuat Dashboard...</p>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
    );

    if (!data) return (
        <div style={{ textAlign: 'center', padding: '60px', color: '#94a3b8', fontSize: '14px', fontWeight: 600 }}>
            Data dashboard tidak tersedia.
        </div>
    );

    const css = `
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        .dash-fade { animation: fadeUp 0.4s ease-out; }
        @media(max-width:768px){ .stat-grid-4{grid-template-columns:1fr 1fr!important} .stat-grid-3{grid-template-columns:1fr 1fr!important} .two-col{grid-template-columns:1fr!important} }
    `;

    // =======================================================
    //  ADMIN SALES
    // =======================================================
    if (user?.peran === 'admin_sales' || user?.role === 'admin_sales') {
        const s = data.summary || {};
        const recentOrders = data.recent || [];
        const pendingActions = recentOrders.filter(o =>
            ['menunggu_survei', 'review_pembayaran'].includes(o.status)
        );

        return (
            <div className="dash-fade" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <style>{css}</style>

                <WelcomeBanner
                    title={`Selamat Datang, ${user?.name} 👋`}
                    subtitle="Panel Penjualan — Buat, pantau, dan kelola seluruh pesanan beton."
                    accentColor="#f59e0b"
                    rightSlot={
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <MetricChip label="Omzet Bulan Ini" value={fmt(s.monthly_revenue)} color="#f59e0b" />
                            <MetricChip label="Pesanan Bulan Ini" value={s.monthly_orders || 0} color="#fff" />
                        </div>
                    }
                />

                {/* ── Stat Cards ── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }} className="stat-grid-4">
                    <StatCard icon={Package} label="Total Pesanan" value={s.total_orders} color="#3b82f6" />
                    <StatCard icon={Activity} label="Pesanan Aktif" value={s.active_orders} color="#f59e0b" />
                    <StatCard icon={CheckCircle2} label="Selesai" value={s.completed} color="#10b981" />
                    <StatCard icon={Droplets} label="Volume Terjual" value={`${Number(s.total_volume || 0).toLocaleString()} m³`} color="#8b5cf6" />
                </div>

                {/* ── Alert: tindakan diperlukan ── */}
                {pendingActions.length > 0 && (
                    <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderLeft: '4px solid #f59e0b', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <AlertTriangle size={18} color="#d97706" />
                            <div>
                                <div style={{ fontSize: '14px', fontWeight: 800, color: '#92400e' }}>Ada {pendingActions.length} pesanan membutuhkan tindakan Anda</div>
                                <div style={{ fontSize: '12px', color: '#b45309', marginTop: '2px' }}>Survei belum selesai atau bukti bayar ditolak</div>
                            </div>
                        </div>
                        <button onClick={() => navigate('/staff/orders')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f59e0b', color: '#0f172a', fontWeight: 800, fontSize: '12px', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s' }}>
                            Lihat Semua <ArrowRight size={13} />
                        </button>
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }} className="two-col">
                    {/* Recent Orders */}
                    <Panel>
                        <PanelHeader icon={Clock} title="Pesanan Terbaru" iconColor="#3b82f6">
                            <button onClick={() => navigate('/staff/orders')} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>
                                Lihat Semua <ArrowRight size={13} />
                            </button>
                        </PanelHeader>
                        <div style={{ padding: '8px 10px' }}>
                            {(data.recent || []).length === 0 ? <EmptyState text="Belum ada pesanan" sub="Pesanan baru akan tampil di sini" /> : (
                                (data.recent || []).map(o => (
                                    <div key={o.id} onClick={() => navigate('/staff/orders')}
                                        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', cursor: 'pointer', transition: 'background 0.15s, border-color 0.15s', border: '1px solid transparent', marginBottom: '4px' }}
                                        onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                                    >
                                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <FileText size={15} color="#94a3b8" />
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.nama_proyek}</div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>{o.nama_pelanggan} · {o.kode_mutu} · {o.volume_m3 || '?'} m³</div>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
                                            <StatusBadge status={o.status} />
                                            <div style={{ fontSize: '10px', color: '#cbd5e1' }}>{new Date(o.dibuat_pada).toLocaleDateString('id-ID')}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </Panel>

                    {/* Quick Actions + Pipeline */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <Panel>
                            <PanelHeader icon={Zap} title="Aksi Cepat" iconColor="#f59e0b" />
                            <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <QuickAction icon={Plus} label="Buat Pesanan Baru" to="/staff/orders/create" color="#f59e0b" />
                                <QuickAction icon={FileText} label="Daftar Pesanan" to="/staff/orders" color="#3b82f6" />
                                <QuickAction icon={Users} label="Data Pelanggan" to="/staff/customers" color="#10b981" />
                            </div>
                        </Panel>

                        <Panel>
                            <PanelHeader icon={BarChart3} title="Pipeline" iconColor="#8b5cf6" />
                            <div style={{ padding: '14px 18px' }}>
                                {(data.pipeline || []).length === 0 ? <EmptyState text="Belum ada data" /> : (
                                    (data.pipeline || []).map((p, i) => {
                                        const maxCount = Math.max(...(data.pipeline || []).map(x => x.count), 1);
                                        const pct = (p.count / maxCount) * 100;
                                        return (
                                            <div key={i} style={{ marginBottom: '14px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>{p.label}</span>
                                                    <span style={{ fontSize: '14px', fontWeight: 900, color: '#0f172a' }}>{p.count}</span>
                                                </div>
                                                <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                                                    <div style={{ height: '100%', borderRadius: '3px', background: p.color || '#f59e0b', width: `${pct}%`, transition: 'width 0.8s ease' }} />
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </Panel>
                    </div>
                </div>
            </div>
        );
    }

    // =======================================================
    //  ADMIN KEUANGAN
    // =======================================================
    if (user?.peran === 'admin_keuangan' || user?.role === 'admin_keuangan') {
        const s = data.summary || {};
        const hasUrgentActions = (data.action_orders || []).length > 0;

        return (
            <div className="dash-fade" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <style>{css}</style>

                <WelcomeBanner
                    title={`Panel Keuangan — ${user?.name}`}
                    subtitle="Monitor arus kas, verifikasi pembayaran, dan piutang berjalan."
                    accentColor="#10b981"
                    rightSlot={
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <MetricChip label="Penerimaan Bulan Ini" value={fmt(s.monthly_income)} color="#10b981" />
                            <MetricChip label="Menunggu Verifikasi" value={s.pending_verif || 0} color="#fbbf24" />
                        </div>
                    }
                />

                {/* ── Alert: verifikasi urgent ── */}
                {hasUrgentActions && (
                    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderLeft: '4px solid #ef4444', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <AlertTriangle size={18} color="#dc2626" />
                            <div>
                                <div style={{ fontSize: '14px', fontWeight: 800, color: '#991b1b' }}>{(data.action_orders || []).length} pembayaran menunggu verifikasi</div>
                                <div style={{ fontSize: '12px', color: '#b91c1c', marginTop: '2px' }}>Segera periksa dan konfirmasi bukti bayar pelanggan</div>
                            </div>
                        </div>
                        <button onClick={() => navigate('/staff/finance/verification')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: '12px', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s' }}>
                            Verifikasi Sekarang <ArrowRight size={13} />
                        </button>
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }} className="stat-grid-4">
                    <StatCard icon={TrendingUp} label="Pendapatan Total" value={fmt(s.total_revenue)} color="#10b981" sub="Sepanjang waktu" />
                    <StatCard icon={AlertTriangle} label="Piutang Berjalan" value={fmt(s.total_piutang)} color="#ef4444" sub="Perlu ditagih" />
                    <StatCard icon={Receipt} label="Invoice Belum Lunas" value={s.unpaid_invoices} color="#f59e0b" />
                    <StatCard icon={ShieldCheck} label="Menunggu Verifikasi" value={s.pending_verif} color="#3b82f6" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="two-col">
                    {/* Action Orders */}
                    <Panel>
                        <PanelHeader icon={Zap} title="Perlu Tindakan Segera" iconColor="#ef4444">
                            <button onClick={() => navigate('/staff/finance/verification')} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#ef4444' }}>
                                Buka Verifikasi <ArrowRight size={13} />
                            </button>
                        </PanelHeader>
                        <div style={{ padding: '8px 10px' }}>
                            {(data.action_orders || []).length === 0 ? (
                                <EmptyState text="Semua bersih!" sub="Tidak ada pembayaran menunggu verifikasi" />
                            ) : (
                                (data.action_orders || []).map(o => (
                                    <div key={o.id} onClick={() => navigate('/staff/finance/verification')}
                                        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', cursor: 'pointer', transition: 'all 0.15s', border: '1px solid transparent', marginBottom: '4px' }}
                                        onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.borderColor = '#fca5a5'; }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                                    >
                                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fca5a5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <AlertTriangle size={15} color="#ef4444" />
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.nama_pelanggan}</div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>{o.metode_bayar === 'termin' ? 'Termin' : 'Tunai'}</div>
                                        </div>
                                        <StatusBadge status={o.status} />
                                    </div>
                                ))
                            )}
                        </div>
                    </Panel>

                    {/* Recent Invoices */}
                    <Panel>
                        <PanelHeader icon={Receipt} title="Invoice Terakhir" iconColor="#f59e0b">
                            <button onClick={() => navigate('/staff/finance/bookkeeping')} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>
                                Pembukuan <ArrowRight size={13} />
                            </button>
                        </PanelHeader>
                        <div style={{ padding: '8px 10px' }}>
                            {(data.recent_invoices || []).length === 0 ? <EmptyState text="Belum ada invoice" /> : (
                                (data.recent_invoices || []).map(inv => (
                                    <div key={inv.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', border: '1px solid transparent', marginBottom: '4px', transition: 'all 0.15s' }}
                                        onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                                    >
                                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: inv.status === 'paid' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${inv.status === 'paid' ? '#86efac' : '#fca5a5'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {inv.status === 'paid' ? <BadgeCheck size={15} color="#16a34a" /> : <Timer size={15} color="#dc2626" />}
                                        </div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.nama_pelanggan || inv.pesanan_id}</div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>{inv.jenis} · {inv.nama_proyek}</div>
                                        </div>
                                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{fmt(inv.jumlah)}</div>
                                            <div style={{ fontSize: '11px', fontWeight: 700, color: inv.status === 'disetujui' ? '#16a34a' : '#dc2626', marginTop: '2px' }}>
                                                {inv.status === 'disetujui' ? '✓ Disetujui' : 'Menunggu'}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </Panel>
                </div>

                {/* Quick Actions */}
                <Panel>
                    <PanelHeader icon={Zap} title="Aksi Cepat" iconColor="#f59e0b" />
                    <div style={{ padding: '14px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }} className="stat-grid-3">
                        <QuickAction icon={ShieldCheck} label="Verifikasi Pembayaran" to="/staff/finance/verification" color="#ef4444" />
                        <QuickAction icon={FileText} label="Pembukuan" to="/staff/finance/bookkeeping" color="#3b82f6" />
                        <QuickAction icon={BarChart3} label="Laporan Keuangan" to="/staff/finance/reports" color="#10b981" />
                    </div>
                </Panel>
            </div>
        );
    }

    // =======================================================
    //  PRODUKSI
    // =======================================================
    if (user?.peran === 'tim_produksi' || user?.peran === 'produksi' || user?.role === 'produksi' || user?.role === 'tim_produksi') {
        const s = data.summary || {};
        const inventoryItems = data.inventory_items || [];
        const criticalItems = inventoryItems.filter(i => parseFloat(i.quantity) <= parseFloat(i.min_stock_level));

        return (
            <div className="dash-fade" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <style>{css}</style>

                <WelcomeBanner
                    title={`Panel Produksi — ${user?.name}`}
                    subtitle="Monitor antrian produksi, level stok material, dan status armada mixer."
                    accentColor="#3b82f6"
                    rightSlot={
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <MetricChip label="Sedang Produksi" value={s.in_production || 0} color="#f59e0b" />
                            <MetricChip label="Dalam Pengiriman" value={s.in_delivery || 0} color="#60a5fa" />
                            <MetricChip label="Antrian Masuk" value={s.accepted || 0} color="#34d399" />
                        </div>
                    }
                />

                {/* ── Alert stok kritis ── */}
                {criticalItems.length > 0 && (
                    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderLeft: '4px solid #ef4444', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <AlertTriangle size={18} color="#dc2626" />
                            <div>
                                <div style={{ fontSize: '14px', fontWeight: 800, color: '#991b1b' }}>{criticalItems.length} material mencapai level kritis!</div>
                                <div style={{ fontSize: '12px', color: '#b91c1c', marginTop: '2px' }}>
                                    {criticalItems.map(i => i.item_name).join(', ')} — segera buat permintaan pembelian
                                </div>
                            </div>
                        </div>
                        <button onClick={() => navigate('/staff/purchase-requests')} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ef4444', color: '#fff', fontWeight: 800, fontSize: '12px', padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                            Buat Permintaan <ArrowRight size={13} />
                        </button>
                    </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }} className="stat-grid-4">
                    <StatCard icon={Droplets} label="Volume Diproduksi" value={`${Number(s.total_volume_prod || 0).toLocaleString()} m³`} color="#3b82f6" />
                    <StatCard icon={Truck} label="Armada Aktif" value={`${s.active_trucks || 0} / ${s.total_trucks || 0}`} color="#10b981" />
                    <StatCard icon={AlertTriangle} label="Material Kritis" value={criticalItems.length} color="#ef4444" />
                    <StatCard icon={Boxes} label="Permintaan Beli" value={s.pending_pr || 0} color="#8b5cf6" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="two-col">
                    {/* Inventory */}
                    <Panel>
                        <PanelHeader icon={Boxes} title="Level Stok Material" iconColor="#10b981">
                            <button onClick={() => navigate('/staff/inventory')} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>
                                Kelola Stok <ArrowRight size={13} />
                            </button>
                        </PanelHeader>
                        <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {(data.inventory_items || []).length === 0 ? <EmptyState text="Data stok belum tersedia" /> : (
                                (data.inventory_items || []).map(item => {
                                    const qty = parseFloat(item.quantity);
                                    const minLvl = parseFloat(item.min_stock_level);
                                    const maxD = Math.max(qty, minLvl * 2, 100);
                                    const pct = Math.min((qty / maxD) * 100, 100);
                                    const isCrit = qty <= minLvl;
                                    const barColor = isCrit ? '#ef4444' : pct < 50 ? '#f59e0b' : '#10b981';
                                    return (
                                        <div key={item.id}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    {isCrit && <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', background: '#fef2f2', border: '1px solid #fca5a5' }}><AlertTriangle size={9} color="#ef4444" /></span>}
                                                    {item.item_name}
                                                </span>
                                                <span style={{ fontSize: '13px', fontWeight: 800, color: isCrit ? '#ef4444' : '#0f172a' }}>
                                                    {Number(qty).toLocaleString('id-ID')} <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8' }}>{item.unit}</span>
                                                </span>
                                            </div>
                                            <div style={{ height: '8px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
                                                <div style={{ height: '100%', borderRadius: '4px', background: barColor, width: `${pct}%`, transition: 'width 0.8s ease' }} />
                                                <div style={{ position: 'absolute', top: 0, bottom: 0, width: '2px', background: '#f59e0b', opacity: 0.7, left: `${Math.min((minLvl / maxD) * 100, 100)}%` }} />
                                            </div>
                                            <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '3px' }}>
                                                Min: {Number(minLvl).toLocaleString('id-ID')} {item.unit}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </Panel>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {/* Antrian */}
                        <Panel>
                            <PanelHeader icon={Construction} title="Antrian Produksi" iconColor="#f59e0b">
                                <button onClick={() => navigate('/staff/produksi-orders')} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#f59e0b' }}>
                                    Proses <ArrowRight size={13} />
                                </button>
                            </PanelHeader>
                            <div style={{ padding: '8px 10px' }}>
                                {(data.queue_orders || []).length === 0 ? <EmptyState text="Tidak ada antrian" sub="Pesanan baru akan masuk di sini" /> : (
                                    (data.queue_orders || []).map(o => (
                                        <div key={o.id} onClick={() => navigate('/staff/produksi-orders')}
                                            style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '10px', cursor: 'pointer', border: '1px solid transparent', marginBottom: '4px', transition: 'all 0.15s' }}
                                            onMouseEnter={e => { e.currentTarget.style.background = '#fffbeb'; e.currentTarget.style.borderColor = '#fde68a'; }}
                                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                                        >
                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', flexShrink: 0 }} />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.nama_proyek}</div>
                                                <div style={{ fontSize: '11px', color: '#94a3b8' }}>{o.nama_pelanggan} | {o.kode_mutu} | {o.volume_m3} m3</div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </Panel>

                        {/* Armada */}
                        <Panel>
                            <PanelHeader icon={Truck} title="Status Armada" iconColor="#3b82f6">
                                <span style={{ fontSize: '11px', color: '#94a3b8' }}>{s.active_trucks || 0} aktif</span>
                            </PanelHeader>
                            <div style={{ padding: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                {(data.fleet_list || []).length === 0 ? <div style={{ gridColumn: '1/-1' }}><EmptyState text="Tidak ada data armada" /></div> : (
                                    (data.fleet_list || []).map(v => {
                                        const isActive = ['bertugas', 'siaga', 'active'].includes(v.status);
                                        return (
                                            <div key={v.no_polisi} style={{ padding: '12px', borderRadius: '10px', background: isActive ? '#f0fdf4' : '#fef2f2', border: `1px solid ${isActive ? '#86efac' : '#fca5a5'}` }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                                                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: v.status === 'siaga' ? '#16a34a' : v.status === 'bertugas' ? '#3b82f6' : '#dc2626' }} />
                                                    <div style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>{v.no_polisi}</div>
                                                </div>
                                                <div style={{ fontSize: '10px', color: '#64748b' }}>{v.jenis} · {v.kapasitas_m3}m³</div>
                                                {v.nama_pengemudi && <div style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>👤 {v.nama_pengemudi}</div>}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </Panel>
                    </div>
                </div>
            </div>
        );
    }

    // =======================================================
    //  LAPANGAN
    // =======================================================
    if (user?.peran === 'tim_lapangan' || user?.peran === 'lapangan' || user?.role === 'lapangan' || user?.role === 'tim_lapangan') {
        const s = data.summary || {};
        return (
            <div className="dash-fade" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <style>{css}</style>

                <WelcomeBanner
                    title={`Halo, ${user?.name}! 🚛`}
                    subtitle="Pusat Misi Pengiriman — Cek tugas aktif dan riwayat pengiriman."
                    accentColor="#3b82f6"
                    rightSlot={
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <MetricChip label="Misi Aktif" value={s.active_count || 0} color="#60a5fa" />
                            <MetricChip label="Total Selesai" value={s.total_done || 0} color="#34d399" />
                        </div>
                    }
                />

                {/* ── Misi aktif ── */}
                <Panel>
                    <PanelHeader icon={Truck} title="Misi Pengiriman Aktif" iconColor="#3b82f6">
                        <button onClick={() => navigate('/staff/delivery-history')} style={{ display: 'flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#3b82f6' }}>
                            Riwayat <ArrowRight size={13} />
                        </button>
                    </PanelHeader>
                    <div style={{ padding: '16px' }}>
                        {(data.active_tasks || []).length === 0 ? (
                            <EmptyState text="Tidak ada tugas aktif saat ini" sub="Tugas baru akan muncul saat Admin Produksi menugaskan Anda." />
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
                                {data.active_tasks.map(task => (
                                    <div key={task.id} onClick={() => navigate('/staff/delivery-history')}
                                        style={{ background: '#fff', border: '1px solid #e2e8f0', borderTop: '3px solid #3b82f6', borderRadius: '14px', padding: '18px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 8px rgba(59,130,246,0.08)' }}
                                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(59,130,246,0.15)'; e.currentTarget.style.borderColor = '#93c5fd'; }}
                                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(59,130,246,0.08)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#3b82f6', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '2px 8px' }}>{task.id}</span>
                                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#fff', background: '#3b82f6', borderRadius: '100px', padding: '3px 10px' }}>Aktif</span>
                                        </div>
                                        <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task.nama_proyek}</h3>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#64748b', fontSize: '12px', marginBottom: '14px' }}>
                                            <MapPin size={12} color="#3b82f6" />
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{task.nama_lokasi || task.alamat_lengkap}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
                                            <span style={{ fontSize: '12px', color: '#94a3b8' }}>{task.nama_pelanggan}</span>
                                            <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{task.volume_m3} m³ · {task.kode_mutu}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </Panel>

                {/* ── Riwayat ── */}
                <Panel>
                    <PanelHeader icon={Clock} title="Riwayat Pengiriman Terakhir" iconColor="#94a3b8" />
                    <div style={{ padding: '8px 10px' }}>
                        {(data.history || []).length === 0 ? <EmptyState text="Belum ada riwayat pengiriman" /> : (
                            (data.history || []).map(h => (
                                <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', border: '1px solid transparent', marginBottom: '4px', transition: 'all 0.15s' }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                                >
                                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: '#f0fdf4', border: '1px solid #86efac', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <BadgeCheck size={15} color="#16a34a" />
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.nama_proyek}</div>
                                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>{h.volume_m3} m³ · {h.nama_lokasi}</div>
                                    </div>
                                    <StatusBadge status={h.status} />
                                </div>
                            ))
                        )}
                    </div>
                </Panel>
            </div>
        );
    }

    // =======================================================
    //  OWNER — Ringkasan Bisnis (bukan operator sistem)
    // =======================================================
    if (user?.peran === 'owner' || user?.role === 'owner') {
        const s = data.summary || {};
        const trend = data.revenue_trend || [];
        const maxTrend = Math.max(...trend.map(t => parseFloat(t.total || 0)), 1);
        const statusLabels = { menunggu_survei: 'Survei', menunggu_pembayaran: 'Menunggu Bayar', review_pembayaran: 'Review', antrian_produksi: 'Antrian', sedang_produksi: 'Produksi', sedang_kirim: 'Pengiriman', menunggu_pelunasan: 'Pelunasan', selesai: 'Selesai', dibatalkan: 'Batal' };
        const statusColors = { menunggu_survei: '#6b7280', menunggu_pembayaran: '#f59e0b', review_pembayaran: '#3b82f6', antrian_produksi: '#f97316', sedang_produksi: '#3b82f6', sedang_kirim: '#8b5cf6', menunggu_pelunasan: '#f43f5e', selesai: '#16a34a', dibatalkan: '#9ca3af' };
        const growthPct = s.last_month_revenue > 0 ? (((s.monthly_revenue - s.last_month_revenue) / s.last_month_revenue) * 100).toFixed(1) : null;

        return (
            <div className="dash-fade" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <style>{css}</style>

                <WelcomeBanner
                    title={`Selamat Datang, ${user?.name} 👑`}
                    subtitle="Ringkasan kinerja bisnis PT Panca Mulia Beton — data real-time."
                    accentColor="#f59e0b"
                    rightSlot={
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <MetricChip label="Omzet Bulan Ini" value={fmt(s.monthly_revenue)} color="#f59e0b" />
                            {growthPct !== null && <MetricChip label="vs Bulan Lalu" value={`${growthPct >= 0 ? '+' : ''}${growthPct}%`} color={growthPct >= 0 ? '#34d399' : '#f87171'} />}
                        </div>
                    }
                />

                {/* Alert: pesanan perlu perhatian */}
                {(s.pending_survey > 0 || s.pending_payment > 0) && (
                    <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderLeft: '4px solid #f59e0b', borderRadius: '14px', padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                        <AlertTriangle size={18} color="#d97706" />
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#92400e' }}>Perhatian Diperlukan</div>
                            <div style={{ fontSize: '12px', color: '#b45309', marginTop: '2px' }}>
                                {s.pending_survey > 0 && `${s.pending_survey} pesanan menunggu survei`}
                                {s.pending_survey > 0 && s.pending_payment > 0 && ' · '}
                                {s.pending_payment > 0 && `${s.pending_payment} pesanan menunggu pembayaran`}
                            </div>
                        </div>
                    </div>
                )}

                {/* KPI Utama */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }} className="stat-grid-4">
                    <StatCard icon={TrendingUp} label="Total Pendapatan" value={fmt(s.total_revenue)} color="#10b981" sub="Sepanjang waktu" />
                    <StatCard icon={AlertTriangle} label="Total Piutang" value={fmt(s.total_piutang)} color="#ef4444" sub="Perlu ditagih" />
                    <StatCard icon={Users} label="Total Pelanggan" value={s.total_customers || 0} color="#3b82f6" sub={`+${s.new_customers_month || 0} bulan ini`} />
                    <StatCard icon={Droplets} label="Volume Terjual" value={`${Number(s.total_volume || 0).toLocaleString()} m³`} color="#8b5cf6" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }} className="stat-grid-4">
                    <StatCard icon={Package} label="Total Pesanan" value={s.total_orders} color="#3b82f6" />
                    <StatCard icon={Activity} label="Pesanan Aktif" value={s.active_orders} color="#f59e0b" />
                    <StatCard icon={CheckSquare} label="Selesai" value={s.completed} color="#10b981" />
                    <StatCard icon={Clock} label="Pesanan Bulan Ini" value={s.monthly_orders || 0} color="#6366f1" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }} className="two-col">
                    {/* Tren Revenue 6 Bulan */}
                    <Panel>
                        <PanelHeader icon={BarChart3} title="Tren Pendapatan 6 Bulan" iconColor="#10b981" />
                        <div style={{ padding: '20px 22px' }}>
                            {trend.length === 0 ? <EmptyState text="Belum ada data pendapatan" /> : (
                                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '120px' }}>
                                    {trend.map((t, i) => {
                                        const pct = (parseFloat(t.total) / maxTrend) * 100;
                                        const label = t.bulan ? t.bulan.slice(5) : '';
                                        return (
                                            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                                                <div style={{ fontSize: '9px', color: '#94a3b8', fontWeight: 700, textAlign: 'center' }}>{fmt(t.total).replace('Rp ', '').slice(0, 7)}</div>
                                                <div style={{ width: '100%', background: 'linear-gradient(to top,#10b981,#34d399)', borderRadius: '6px 6px 0 0', height: `${Math.max(pct, 4)}%`, transition: 'height 0.8s ease', boxShadow: '0 2px 8px rgba(16,185,129,0.3)' }} />
                                                <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 700 }}>{label}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </Panel>

                    {/* Mutu Populer */}
                    <Panel>
                        <PanelHeader icon={CircleDot} title="Mutu Terlaris" iconColor="#8b5cf6" />
                        <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {(data.popular_grades || []).length === 0 ? <EmptyState text="Belum ada data" /> :
                                (data.popular_grades || []).map((g, i) => {
                                    const max = Math.max(...(data.popular_grades || []).map(x => x.count), 1);
                                    return (
                                        <div key={i}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>{g.kode_mutu}</span>
                                                <span style={{ fontSize: '11px', color: '#64748b' }}>{g.count}x · {Number(g.total_vol || 0).toLocaleString()} m³</span>
                                            </div>
                                            <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                                                <div style={{ height: '100%', background: 'linear-gradient(90deg,#8b5cf6,#7c3aed)', borderRadius: '3px', width: `${(g.count / max) * 100}%`, transition: 'width 0.8s ease' }} />
                                            </div>
                                        </div>
                                    );
                                })
                            }
                        </div>
                    </Panel>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="two-col">
                    {/* Top Pelanggan */}
                    <Panel>
                        <PanelHeader icon={Users} title="Top 5 Pelanggan" iconColor="#f59e0b" />
                        <div style={{ padding: '8px 10px' }}>
                            {(data.top_customers || []).length === 0 ? <EmptyState text="Belum ada data" /> :
                                (data.top_customers || []).map((c, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', border: '1px solid transparent', marginBottom: '4px', transition: 'all 0.15s' }}
                                        onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}>
                                        <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '14px', color: '#0f172a', flexShrink: 0 }}>{i + 1}</div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {c.tipe === 'perusahaan' && c.nama_perusahaan ? c.nama_perusahaan : c.name}
                                            </div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>{c.order_count} pesanan · {Number(c.total_volume).toLocaleString()} m³</div>
                                        </div>
                                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{fmt(c.total_spent)}</div>
                                        </div>
                                    </div>
                                ))
                            }
                        </div>
                    </Panel>

                    {/* Pipeline */}
                    <Panel>
                        <PanelHeader icon={BarChart3} title="Pipeline Pesanan" iconColor="#6366f1" />
                        <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {(data.pipeline || []).map((p, i) => {
                                const maxCount = Math.max(...(data.pipeline || []).map(x => x.count), 1);
                                return (
                                    <div key={i}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>{statusLabels[p.status] || p.status}</span>
                                            <span style={{ fontSize: '14px', fontWeight: 900, color: '#0f172a' }}>{p.count}</span>
                                        </div>
                                        <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                                            <div style={{ height: '100%', borderRadius: '3px', background: statusColors[p.status] || '#6b7280', width: `${(p.count / maxCount) * 100}%`, transition: 'width 0.9s ease' }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Panel>
                </div>
            </div>
        );
    }

    // =======================================================
    //  SUPER ADMIN — Maintenance & Sistem (bukan bisnis)
    // =======================================================
    if (user?.peran === 'super_admin' || user?.role === 'super_admin') {
        const s = data.summary || {};
        const statusLabels = { menunggu_survei: 'Survei', menunggu_pembayaran: 'Menunggu Bayar', review_pembayaran: 'Verifikasi Bayar', antrian_produksi: 'Antrean', sedang_produksi: 'Produksi', sedang_kirim: 'Dikirim', menunggu_pelunasan: 'Pelunasan', selesai: 'Selesai', dibatalkan: 'Batal' };
        const statusColors = { menunggu_survei: '#6b7280', menunggu_pembayaran: '#f59e0b', review_pembayaran: '#3b82f6', antrian_produksi: '#f97316', sedang_produksi: '#3b82f6', sedang_kirim: '#8b5cf6', menunggu_pelunasan: '#f43f5e', selesai: '#16a34a', dibatalkan: '#9ca3af' };
        return (
            <div className="dash-fade" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <style>{css}</style>

                <WelcomeBanner
                    title={`Panel Super Admin — ${user?.name}`}
                    subtitle="Manajemen sistem, pengguna, dan pemeliharaan platform PMB Ready-Mix."
                    accentColor="#6366f1"
                    rightSlot={
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <MetricChip label="Total Pesanan" value={s.total_orders || 0} color="#f59e0b" />
                            <MetricChip label="Pesanan Aktif" value={s.active_orders || 0} color="#60a5fa" />
                        </div>
                    }
                />

                {/* Info banner */}
                <div style={{ background: 'linear-gradient(135deg,#eef2ff,#e0e7ff)', border: '1px solid #c7d2fe', borderLeft: '4px solid #6366f1', borderRadius: '14px', padding: '14px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <ShieldCheck size={20} color="#6366f1" />
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#3730a3' }}>Mode Super Admin — Maintenance Sistem</div>
                        <div style={{ fontSize: '12px', color: '#4338ca', marginTop: '2px' }}>Anda berperan sebagai pengelola sistem (developer). Gunakan menu Manajemen Pengguna untuk mengelola akun staf perusahaan.</div>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }} className="stat-grid-4">
                    <StatCard icon={Package} label="Total Pesanan" value={s.total_orders} color="#3b82f6" />
                    <StatCard icon={Activity} label="Pesanan Aktif" value={s.active_orders} color="#f59e0b" />
                    <StatCard icon={CheckSquare} label="Selesai" value={s.completed} color="#10b981" />
                    <StatCard icon={TrendingUp} label="Total Pendapatan" value={fmt(s.total_revenue)} color="#10b981" sub="Selesai" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="two-col">
                    {/* Pipeline */}
                    <Panel>
                        <PanelHeader icon={BarChart3} title="Pipeline Pesanan" iconColor="#6366f1" />
                        <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {(data.pipeline || []).map((p, i) => {
                                const maxCount = Math.max(...(data.pipeline || []).map(x => x.count), 1);
                                return (
                                    <div key={i}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>{statusLabels[p.status] || p.status}</span>
                                            <span style={{ fontSize: '14px', fontWeight: 900, color: '#0f172a' }}>{p.count}</span>
                                        </div>
                                        <div style={{ height: '6px', background: '#f1f5f9', borderRadius: '3px', overflow: 'hidden' }}>
                                            <div style={{ height: '100%', borderRadius: '3px', background: statusColors[p.status] || '#6b7280', width: `${(p.count / maxCount) * 100}%`, transition: 'width 0.9s ease' }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Panel>

                    {/* Aksi Cepat Sistem */}
                    <Panel>
                        <PanelHeader icon={ShieldCheck} title="Manajemen Sistem" iconColor="#6366f1" />
                        <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <QuickAction icon={Users} label="Kelola Pengguna" to="/staff/superadmin/users" color="#6366f1" />
                            <QuickAction icon={Boxes} label="Parameter Sistem" to="/staff/superadmin/parameters" color="#8b5cf6" />
                            <QuickAction icon={BarChart3} label="Mutu Beton" to="/staff/superadmin/grades" color="#3b82f6" />
                            <QuickAction icon={Truck} label="Kelola Armada" to="/staff/vehicles" color="#f59e0b" />
                            <QuickAction icon={FileText} label="Laporan Keuangan" to="/staff/finance/reports" color="#10b981" />
                        </div>
                    </Panel>
                </div>

                {/* Recent Orders */}
                <Panel>
                    <PanelHeader icon={Clock} title="10 Pesanan Terbaru" iconColor="#3b82f6" />
                    <div style={{ padding: '8px 10px' }}>
                        {(data.recent || []).length === 0 ? <EmptyState text="Belum ada pesanan" /> :
                            (data.recent || []).map(o => (
                                <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', border: '1px solid transparent', marginBottom: '4px', transition: 'all 0.15s' }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.nama_proyek}</div>
                                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>{o.nama_pelanggan} · {o.kode_mutu} · {o.volume_m3} m³</div>
                                    </div>
                                    <StatusBadge status={o.status} />
                                </div>
                            ))
                        }
                    </div>
                </Panel>
            </div>
        );
    }

    // =======================================================
    //  OWNER / SUPER ADMIN — LEGACY (tidak akan tercapai)
    // =======================================================
    if (false) {
        const s = data.summary || {};
        const statusLabels = { menunggu_survei: 'Survei', menunggu_pembayaran: 'Menunggu Bayar', review_pembayaran: 'Review', antrian_produksi: 'Antrian', sedang_produksi: 'Produksi', sedang_kirim: 'Pengiriman', menunggu_pelunasan: 'Pelunasan', selesai: 'Selesai', dibatalkan: 'Batal' };
        const statusColors = { menunggu_survei: '#6b7280', menunggu_pembayaran: '#f59e0b', review_pembayaran: '#3b82f6', antrian_produksi: '#f97316', sedang_produksi: '#3b82f6', sedang_kirim: '#8b5cf6', menunggu_pelunasan: '#f43f5e', selesai: '#16a34a', dibatalkan: '#9ca3af' };

        return (
            <div className="dash-fade" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <style>{css}</style>

                <WelcomeBanner
                    title={user?.role === 'super_admin' ? 'Panel Super Admin' : 'Panel Owner'}
                    subtitle="Pemantauan menyeluruh sistem operasional PT Panca Mulia Beton."
                    accentColor="#f59e0b"
                    rightSlot={
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <MetricChip label="Omzet Bulan Ini" value={fmt(s.monthly_revenue)} color="#f59e0b" />
                            <MetricChip label="Bulan Lalu" value={fmt(s.last_month_revenue)} color="rgba(255,255,255,0.5)" />
                        </div>
                    }
                />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }} className="stat-grid-4">
                    <StatCard icon={Package} label="Total Pesanan" value={s.total_orders} color="#3b82f6" />
                    <StatCard icon={Activity} label="Pesanan Aktif" value={s.active_orders} color="#f59e0b" />
                    <StatCard icon={TrendingUp} label="Total Pendapatan" value={fmt(s.total_revenue)} color="#10b981" sub="Sepanjang waktu" />
                    <StatCard icon={AlertTriangle} label="Total Piutang" value={fmt(s.total_piutang)} color="#ef4444" sub="Perlu ditagih" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="two-col">
                    {/* Pipeline */}
                    <Panel>
                        <PanelHeader icon={BarChart3} title="Pipeline Pesanan" iconColor="#8b5cf6" />
                        <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {(data.pipeline || []).map((p, i) => {
                                const maxCount = Math.max(...(data.pipeline || []).map(x => x.count), 1);
                                const pct = (p.count / maxCount) * 100;
                                const label = statusLabels[p.status] || p.status;
                                const color = statusColors[p.status] || '#6b7280';
                                return (
                                    <div key={i}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                            <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>{label}</span>
                                            <span style={{ fontSize: '15px', fontWeight: 900, color: '#0f172a' }}>{p.count}</span>
                                        </div>
                                        <div style={{ height: '7px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div style={{ height: '100%', borderRadius: '4px', background: color, width: `${pct}%`, transition: 'width 0.9s ease' }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Panel>

                    {/* Top Customers */}
                    <Panel>
                        <PanelHeader icon={Users} title="Top Pelanggan" iconColor="#f59e0b" />
                        <div style={{ padding: '8px 10px' }}>
                            {(data.top_customers || []).length === 0 ? <EmptyState text="Belum ada data" /> : (
                                (data.top_customers || []).map((c, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', border: '1px solid transparent', marginBottom: '4px', transition: 'all 0.15s' }}
                                        onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                                    >
                                        <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '14px', color: '#0f172a', flexShrink: 0 }}>{i + 1}</div>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>{c.order_count} pesanan · {Number(c.total_volume).toLocaleString()} m³</div>
                                        </div>
                                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{fmt(c.total_spent)}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </Panel>

                    {/* Stok Material */}
                    <Panel>
                        <PanelHeader icon={Boxes} title="Stok Material" iconColor="#10b981" />
                        <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {(data.inventory_items || []).length === 0 ? <EmptyState text="Data stok belum tersedia" /> : (
                                (data.inventory_items || []).map(item => {
                                    const qty = parseFloat(item.quantity), minLvl = parseFloat(item.min_stock_level);
                                    const maxD = Math.max(qty, minLvl * 2, 100), pct = Math.min((qty / maxD) * 100, 100);
                                    const isCrit = qty <= minLvl;
                                    return (
                                        <div key={item.id}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    {isCrit && <AlertTriangle size={11} color="#ef4444" />} {item.item_name}
                                                </span>
                                                <span style={{ fontSize: '13px', fontWeight: 800, color: isCrit ? '#ef4444' : '#0f172a' }}>
                                                    {Number(qty).toLocaleString('id-ID')} {item.unit}
                                                </span>
                                            </div>
                                            <div style={{ height: '7px', background: '#f1f5f9', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
                                                <div style={{ height: '100%', borderRadius: '4px', background: isCrit ? '#ef4444' : '#10b981', width: `${pct}%`, transition: 'width 0.8s ease' }} />
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </Panel>

                    {/* Recent Orders */}
                    <Panel>
                        <PanelHeader icon={Clock} title="Pesanan Terbaru" iconColor="#3b82f6" />
                        <div style={{ padding: '8px 10px' }}>
                            {(data.recent || []).slice(0, 6).map(o => (
                                <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', borderRadius: '12px', border: '1px solid transparent', marginBottom: '4px', transition: 'all 0.15s' }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
                                >
                                    <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <FileText size={14} color="#94a3b8" />
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.nama_proyek}</div>
                                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>{o.nama_pelanggan} · {o.kode_mutu}</div>
                                    </div>
                                    <StatusBadge status={o.status} />
                                </div>
                            ))}
                            {(!data.recent || data.recent.length === 0) && <EmptyState text="Belum ada pesanan" />}
                        </div>
                    </Panel>
                </div>
            </div>
        );
    }

    // Fallback
    return (
        <div style={{ textAlign: 'center', padding: '60px', color: '#94a3b8', fontSize: '14px', fontWeight: 600 }}>
            Dashboard untuk role "<strong>{user?.peran || user?.role}</strong>" belum tersedia.
        </div>
    );
}
