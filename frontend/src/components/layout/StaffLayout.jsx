import React, { useState, useContext } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import {
    LayoutDashboard,
    ClipboardList,
    UserCheck,
    FileText,
    Truck,
    Settings,
    LogOut,
    Menu,
    X,
    Bell,
    ChevronRight,
    Building2,
    BarChart3,
    Package,
    Users,
    CreditCard,
    CheckCircle,
    Database,
    Activity,
    MapPin,
    FileSearch,
    User
} from 'lucide-react';

const StaffLayout = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const [isSidebarOpen, setSidebarOpen] = useState(false);

    // Normalize user role
    const userRole = (user?.peran || user?.role || 'admin_sales').toLowerCase();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const roleInfo = {
        owner: { label: 'Owner / Direktur', color: '#a855f7', icon: UserCheck },
        admin_sales: { label: 'Admin Sales', color: '#f59e0b', icon: ClipboardList },
        admin_keuangan: { label: 'Admin Keuangan', color: '#3b82f6', icon: FileText },
        tim_produksi: { label: 'Kepala Produksi', color: '#10b981', icon: Package },
        produksi: { label: 'Kepala Produksi', color: '#10b981', icon: Package },
        tim_lapangan: { label: 'Tim Lapangan', color: '#6366f1', icon: Truck },
        lapangan: { label: 'Tim Lapangan', color: '#6366f1', icon: Truck },
        super_admin: { label: 'System Admin', color: '#ef4444', icon: Settings },
    };

    const currentRole = roleInfo[userRole] || roleInfo.admin_sales;

    // Comprehensive Menu Grouping Logic
    const getGroupedMenus = () => {
        const groups = [];

        // 1. DASHBOARD & UTAMA
        const mainItems = [];
        if (['owner', 'admin_sales', 'admin_keuangan', 'tim_produksi', 'produksi', 'super_admin'].includes(userRole)) {
            mainItems.push({ path: '/staff/dashboard', icon: LayoutDashboard, label: userRole === 'super_admin' ? 'System Dashboard' : 'Dashboard' });
        }
        if (mainItems.length > 0) groups.push({ title: 'Monitoring Utama', items: mainItems });

        // 2. OPERASIONAL (Sales, Produksi, Lapangan)
        const operasionalItems = [];
        if (['admin_sales', 'owner'].includes(userRole)) {
            operasionalItems.push({ path: '/staff/orders/create', icon: MapPin, label: 'Buat Pesanan' });
            operasionalItems.push({ path: '/staff/orders', icon: FileText, label: 'Daftar Pesanan' });
            operasionalItems.push({ path: '/staff/customers', icon: Users, label: 'Daftar Pelanggan' });
        }
        if (['tim_produksi', 'produksi', 'super_admin'].includes(userRole)) {
            operasionalItems.push({ path: '/staff/production-incoming', icon: Package, label: 'Pesanan Masuk' });
            operasionalItems.push({ path: '/staff/produksi-orders', icon: Activity, label: 'Proses Produksi' });
            operasionalItems.push({ path: '/staff/production-history', icon: FileText, label: 'Riwayat Produksi' });
        }
        if (['tim_lapangan', 'lapangan', 'super_admin'].includes(userRole)) {
            operasionalItems.push({ path: '/staff/survey-lapangan', icon: MapPin, label: 'Survei Lokasi' });
            operasionalItems.push({ path: '/staff/delivery-history', icon: Truck, label: 'Monitor Pengantaran' });
        }
        if (operasionalItems.length > 0) groups.push({ title: 'Operasional Lapangan', items: operasionalItems });

        // 3. KEUANGAN & BISNIS
        const financeItems = [];
        if (['admin_keuangan', 'super_admin'].includes(userRole)) {
            financeItems.push({ path: '/staff/finance/verification', icon: CheckCircle, label: 'Kwitansi / DP' });
            financeItems.push({ path: '/staff/finance/collective', icon: FileText, label: 'Tagihan Kolektif B2B' });
            financeItems.push({ path: '/staff/finance/inventory', icon: Package, label: 'Stok & Pengadaan' });
        }
        if (financeItems.length > 0) groups.push({ title: 'Manajemen Keuangan', items: financeItems });

        // 4. ANALITIK & LAPORAN
        const reportItems = [];
        if (['owner', 'admin_keuangan', 'super_admin'].includes(userRole)) {
            reportItems.push({ path: '/staff/global-reports', icon: BarChart3, label: 'Laporan Global' });
            reportItems.push({ path: '/staff/finance/reports', icon: BarChart3, label: 'Laporan Keuangan' });
            reportItems.push({ path: '/staff/finance/order-report', icon: FileSearch, label: 'Laporan Penjualan' });
            reportItems.push({ path: '/staff/finance/stock-reports', icon: Database, label: 'Laporan Stok' });
        }
        if (reportItems.length > 0) groups.push({ title: 'Analitik & Laporan', items: reportItems });

        // 5. MANAJEMEN ASET & KONFIGURASI
        const assetItems = [];
        if (['tim_produksi', 'produksi', 'super_admin', 'admin_keuangan'].includes(userRole)) {
            assetItems.push({ path: '/staff/inventory', icon: Database, label: 'Stok Gudang' });
            assetItems.push({ path: '/staff/purchase-requests', icon: FileSearch, label: 'Pengajuan Stok' });
        }
        if (['tim_produksi', 'produksi', 'super_admin'].includes(userRole)) {
            assetItems.push({ path: '/staff/manage-vehicles', icon: Truck, label: 'Kelola Armada' });
        }
        if (['admin_sales', 'super_admin'].includes(userRole)) {
            assetItems.push({ path: '/staff/concrete-grades', icon: Package, label: 'Kelola Mutu Beton' });
        }
        if (assetItems.length > 0) groups.push({ title: 'Manajemen Aset', items: assetItems });

        // 6. KONFIGURASI SISTEM
        const systemItems = [];
        if (['super_admin'].includes(userRole)) {
            systemItems.push({ path: '/staff/manage-users', icon: User, label: 'Kelola Pengguna' });
        }
        if (['super_admin', 'admin_keuangan'].includes(userRole)) {
            systemItems.push({ path: '/staff/system-params', icon: Settings, label: 'Parameter Sistem' });
        }
        if (systemItems.length > 0) groups.push({ title: 'Konfigurasi Sistem', items: systemItems });

        return groups;
    };

    const SB_WIDTH = '260px';

    return (
        <div style={{
            display: 'flex',
            minHeight: '100vh',
            fontFamily: "'Outfit', sans-serif",
            background: '#f8fafc'
        }}>
            {/* ════════════════════ PINNED PREMIUM SIDEBAR ════════════════════ */}
            <aside style={{
                width: SB_WIDTH,
                height: '100vh',
                background: 'linear-gradient(160deg, #0f172a 0%, #1e3a6e 100%)',
                display: 'flex', flexDirection: 'column',
                position: 'fixed',
                left: 0,
                top: 0,
                zIndex: 1000,
                transition: 'all 0.3s ease',
                boxShadow: '4px 0 20px rgba(0, 0, 0, 0.2)',
                borderRight: '1px solid rgba(255,255,255,0.05)'
            }} className="no-scrollbar">
                {/* Background pattern matching login page */}
                <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(245,158,11,0.06) 1px, transparent 1px)', backgroundSize: '30px 30px', pointerEvents: 'none' }} />


                {/* Header with Depth */}
                <div style={{ padding: '32px 24px 24px', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            width: '42px', height: '42px', background: '#fff', borderRadius: '12px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '7px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                        }}>
                            <img src="/images/logo_asli.png" alt="PMB" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </div>
                        <div>
                            <div style={{ fontSize: '15px', fontWeight: 900, color: '#fff', letterSpacing: '-0.3px', lineHeight: 1.1 }}>
                                Panca Mulia Beton
                            </div>
                            <div style={{ fontSize: '9px', fontWeight: 800, color: 'rgba(255,255,255,0.25)', letterSpacing: '2px', textTransform: 'uppercase', marginTop: '2px' }}>
                                ENTERPRISE
                            </div>
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 24px 16px' }} />

                {/* Grouped Menu */}
                <nav style={{ flex: 1, overflowY: 'auto', padding: '0 12px 20px', scrollbarWidth: 'none' }} className="no-scrollbar">
                    {getGroupedMenus().map((group, gIdx) => (
                        <div key={gIdx} style={{ marginBottom: '24px' }}>
                            <div style={{
                                padding: '0 16px 10px', fontSize: '9px', fontWeight: 800,
                                color: 'rgba(255,255,255,0.25)', letterSpacing: '2px', textTransform: 'uppercase'
                            }}>
                                {group.title}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                {group.items.map((item, iIdx) => {
                                    const isActive = location.pathname === item.path;
                                    return (
                                        <NavLink
                                            key={iIdx}
                                            to={item.path}
                                            end
                                            style={({ isActive }) => ({
                                                display: 'flex', alignItems: 'center', gap: '12px',
                                                padding: '11px 16px', borderRadius: '12px',
                                                textDecoration: 'none', transition: 'all 0.2s ease',
                                                background: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
                                                color: isActive ? '#fff' : 'rgba(255,255,255,0.5)',
                                                fontWeight: isActive ? 700 : 500,
                                                position: 'relative'
                                            })}
                                        >
                                            <item.icon size={17} style={{
                                                color: isActive ? currentRole.color : 'inherit',
                                                filter: isActive ? `drop-shadow(0 0 8px ${currentRole.color}40)` : 'none'
                                            }} />
                                            <span style={{ fontSize: '13.5px', flex: 1 }}>{item.label}</span>

                                            {isActive && (
                                                <div style={{
                                                    position: 'absolute', left: 0, top: '25%', bottom: '25%', width: '3px',
                                                    background: currentRole.color, borderRadius: '0 4px 4px 0',
                                                    boxShadow: `0 0 10px ${currentRole.color}`
                                                }} />
                                            )}
                                            {isActive && <ChevronRight size={13} style={{ opacity: 0.3 }} />}
                                        </NavLink>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Profile Card Footer */}
                <div style={{ padding: '16px', marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '10px', padding: '12px',
                        background: 'rgba(255,255,255,0.04)', borderRadius: '14px',
                        border: '1px solid rgba(255,255,255,0.06)'
                    }}>
                        <div style={{
                            width: '36px', height: '36px', borderRadius: '10px',
                            background: currentRole.color, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 900, color: '#fff', fontSize: '14px'
                        }}>
                            {user?.name?.charAt(0).toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {user?.name}
                            </div>
                            <div style={{ fontSize: '9px', fontWeight: 800, color: currentRole.color, textTransform: 'uppercase', marginTop: '2px' }}>
                                {currentRole.label}
                            </div>
                        </div>
                        <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.2)', cursor: 'pointer' }}>
                            <LogOut size={14} />
                        </button>
                    </div>
                </div>
            </aside>

            {/* ════════════════════ CONTENT AREA ════════════════════ */}
            <div style={{
                flex: 1, display: 'flex', flexDirection: 'column',
                minWidth: 0, marginLeft: SB_WIDTH
            }}>

                <header style={{
                    height: '64px',
                    background: '#fff',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0 32px',
                    position: 'sticky', top: 0, zIndex: 999
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '3px', height: '20px', background: currentRole.color, borderRadius: '4px' }} />
                        <div>
                            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Panel Operasional</div>
                            <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700 }}>ENTERPRISE SYSTEM v2.0</div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <button style={{
                            width: '38px', height: '38px', borderRadius: '10px', background: '#f8fafc',
                            border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: '#64748b', cursor: 'pointer', position: 'relative'
                        }}>
                            <Bell size={18} />
                            <span style={{
                                position: 'absolute', top: '9px', right: '9px', width: '7px', height: '7px',
                                background: '#ef4444', borderRadius: '50%', border: '2px solid #fff'
                            }} />
                        </button>

                        <div style={{
                            display: 'flex', alignItems: 'center', gap: '10px', padding: '5px 12px',
                            background: '#f8fafc', borderRadius: '100px', border: '1px solid #e2e8f0'
                        }}>
                            <div style={{
                                width: '28px', height: '28px', borderRadius: '50%',
                                background: currentRole.color, display: 'flex',
                                alignItems: 'center', justifyContent: 'center',
                                color: '#fff', fontWeight: 900, fontSize: '11px'
                            }}>
                                {user?.name?.charAt(0).toUpperCase()}
                            </div>
                            <div style={{ textAlign: 'left' }}>
                                <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', lineHeight: 1.1 }}>{user?.name}</div>
                                <div style={{ fontSize: '9px', fontWeight: 800, color: currentRole.color, textTransform: 'uppercase' }}>{currentRole.label}</div>
                            </div>
                        </div>
                    </div>
                </header>

                <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }} className="no-scrollbar">
                    <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
                        <Outlet />
                    </div>
                </main>
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                .nav-link:hover { transform: translateX(3px); background: rgba(255,255,255,0.04) !important; color: #fff !important; }
            `}</style>
        </div>
    );
};

export default StaffLayout;
