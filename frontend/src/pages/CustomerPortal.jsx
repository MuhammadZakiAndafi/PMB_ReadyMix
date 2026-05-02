import React, { useState, useEffect, useContext } from 'react';
import { Routes, Route, useNavigate, Navigate, Link } from 'react-router-dom';
import api from '../utils/api';
import { AuthContext } from '../context/AuthContext';
import Swal from 'sweetalert2';
import { FileText, Layers, LogOut, ArrowRight, UserCircle, Building2, Truck, ShieldCheck, CheckCircle, Clock } from 'lucide-react';
import { StatusBadge } from '../components/SharedUI';
// We reuse the existing TrackingPortal for individual order tracking
import TrackingPortal from './TrackingPortal';

const formatRp = (num) => 'Rp ' + Number(num || 0).toLocaleString('id-ID');

// Portal Login dihapus sepenuhnya karena sudah pindah ke halaman Home.jsx
function PortalDashboard() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const { user, logout } = useContext(AuthContext);

    useEffect(() => {
        api.get('/portal/dashboard')
            .then(res => setData(res.data))
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const handleLogout = () => {
        logout();
        window.location.href = '/';
    };

    if (loading) return <div style={{ padding: '60px', textAlign: 'center', fontFamily: "'Outfit', sans-serif" }}>Memuat dashboard...</div>;

    return (
        <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: "'Outfit', sans-serif" }}>
            <nav style={{ background: '#fff', padding: '16px 5%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Building2 size={20} color="#fff" />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '18px', fontWeight: 900, color: '#0f172a', margin: 0 }}>Client Portal</h1>
                        <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>PMB Ready-Mix</p>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ textAlign: 'right', display: 'none', '@media (min-width: 640px)': { display: 'block' } }}>
                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{user?.perusahaan || user?.nama}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>NPWP / HP: {user?.id}</div>
                    </div>
                    <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>
                        <LogOut size={14} /> Keluar
                    </button>
                </div>
            </nav>

            <main style={{ padding: '40px 5%', maxWidth: '1200px', margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px' }}>
                
                {/* Tagihan Kolektif: Hanya muncul jika user adalah B2B (perusahaan) ATAU pernah punya tagihan kolektif sebelumnya */}
                {(user?.tipe === 'perusahaan' || data?.recentInvoices?.length > 0) && (
                <div style={{ background: '#fff', borderRadius: '20px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                        <div style={{ padding: '10px', borderRadius: '12px', background: '#eff6ff', color: '#3b82f6' }}><FileText size={20} /></div>
                        <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>Tagihan Kolektif B2B</h2>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {data?.recentInvoices?.length === 0 ? (
                            <p style={{ fontSize: '13px', color: '#94a3b8', textAlign: 'center', padding: '20px' }}>Belum ada tagihan kolektif.</p>
                        ) : (
                            data?.recentInvoices?.map(inv => (
                                <div key={inv.id} style={{ border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', transition: 'all 0.2s' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{inv.nomor_invoice}</span>
                                        <StatusBadge status={inv.status} />
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '10px' }}>Periode: {inv.periode_bulan}</div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '15px', fontWeight: 900, color: '#3b82f6' }}>{formatRp(inv.grand_total)}</span>
                                        <button style={{ padding: '6px 12px', background: '#f8fafc', color: '#0f172a', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
                                            Lihat Detail
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
                )}

                {/* Pesanan Aktif */}
                <div style={{ background: '#fff', borderRadius: '20px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                        <div style={{ padding: '10px', borderRadius: '12px', background: '#fffbeb', color: '#f59e0b' }}><Truck size={20} /></div>
                        <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>Pesanan Aktif</h2>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {data?.recentOrders?.length === 0 ? (
                            <p style={{ fontSize: '13px', color: '#94a3b8', textAlign: 'center', padding: '20px' }}>Belum ada pesanan aktif.</p>
                        ) : (
                            data?.recentOrders?.map(order => {
                                // Hitung total jika total_harga null (karena order jenis tempo)
                                const total = parseFloat(order.total_harga) || (parseFloat(order.dpp || 0) + parseFloat(order.ppn || 0)) || 0;
                                
                                return (
                                <Link key={order.id} to={`/portal/track/${order.id}`} style={{ textDecoration: 'none', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', display: 'block', transition: 'all 0.2s', background: '#fff' }}
                                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(245,158,11,0.1)'; }}
                                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.boxShadow = 'none'; }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                        <span style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>Order #{order.id}</span>
                                        <StatusBadge status={order.status} />
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Lokasi: {order.nama_lokasi}</div>
                                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>Volume: {order.volume_m3 || 'Belum ditentukan'} {order.volume_m3 ? 'm³' : ''} {order.kode_mutu ? `(${order.kode_mutu})` : ''}</div>
                                    {total > 0 && (
                                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#10b981', marginBottom: '12px' }}>
                                            {formatRp(total)}
                                        </div>
                                    )}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed #e2e8f0', paddingTop: '12px' }}>
                                        <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Lacak Pengiriman</span>
                                        <ArrowRight size={14} color="#f59e0b" />
                                    </div>
                                </Link>
                                );
                            })
                        )}
                    </div>
                </div>

            </main>
        </div>
    );
}

export default function CustomerPortal() {
    const { user } = useContext(AuthContext);
    const isCustomer = user && (user.peran === 'customer' || user.role === 'customer');

    return (
        <Routes>
            <Route path="dashboard" element={isCustomer ? <PortalDashboard /> : <Navigate to="/" />} />
            {/* Reuse existing tracking page but protect it */}
            <Route path="track/:id" element={isCustomer ? <TrackingPortal isClientPortal={true} /> : <Navigate to="/" />} />
            <Route path="*" element={<Navigate to={isCustomer ? "/portal/dashboard" : "/"} />} />
        </Routes>
    );
}
