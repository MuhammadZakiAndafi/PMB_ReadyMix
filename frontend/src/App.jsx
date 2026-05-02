import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { Truck, Home as HomeIcon, UserCircle, LayoutDashboard } from 'lucide-react';
import { AuthProvider, AuthContext } from './context/AuthContext';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import TrackingPortal from './pages/TrackingPortal';
import CompanyTrackingPortal from './pages/CompanyTrackingPortal';
import CustomerPortal from './pages/CustomerPortal';
import StaffDashboard from './pages/StaffDashboard';
import StaffLayout from './components/layout/StaffLayout';
import OrderCreate from './pages/admin_sales/OrderCreate';
import OrderList from './pages/admin_sales/OrderList';
import CustomerList from './pages/admin_sales/CustomerList';
import FinancialVerification from './pages/admin_keuangan/FinancialVerification';
// Pembukuan telah dihapus berdasarkan request penyederhaan.
import FinanceInventory from './pages/admin_keuangan/FinanceInventory';
import FinanceReports from './pages/admin_keuangan/FinanceReports';
import FinanceCollectiveBilling from './pages/admin_keuangan/FinanceCollectiveBilling';
import StockReports from './pages/admin_keuangan/StockReports';
import OrderReport from './pages/admin_keuangan/OrderReport';
import InventoryMonitor from './pages/produksi/InventoryMonitor';
import ProductionOrderMonitor from './pages/produksi/ProductionOrderMonitor';
import PurchaseRequestMonitor from './pages/produksi/PurchaseRequestMonitor';
import ProductionIncoming from './pages/produksi/ProductionIncoming';
import ProductionHistory from './pages/produksi/ProductionHistory';
import DeliveryMonitor from './pages/lapangan/DeliveryMonitor';
import SurveyMonitor from './pages/lapangan/SurveyMonitor';
import ManageUsers from './pages/super_admin/ManageUsers';
import ConcreteGrades from './pages/super_admin/ConcreteGrades';
import ManageVehicles from './pages/super_admin/ManageVehicles';
import SystemParams from './pages/super_admin/SystemParams';
import GlobalReports from './pages/super_admin/GlobalReports';
import LaporanStok from './pages/produksi/LaporanStok';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useContext(AuthContext);

    if (loading) return <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Outfit',sans-serif", color: '#64748b' }}>Memuat sistem...</div>;
    if (!user) return <Navigate to="/login" />;
    // Support both peran (new) and role (old alias) field names
    const userRole = user.peran || user.role;
    if (allowedRoles && !allowedRoles.includes(userRole)) return <Navigate to="/" />;

    return children;
};

const Navigation = () => {
    const { user, logout } = useContext(AuthContext);

    return (
        <nav className="border-b-4 border-amber-500 bg-gray-900 sticky top-0 z-50 shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-20">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 overflow-hidden rounded-lg">
                            <img src="/images/logo.png" alt="Panca Mulia Beton" className="w-full h-full object-contain" />
                        </div>
                        <div className="flex flex-col">
                            <Link to="/" className="text-xl font-black tracking-tight uppercase text-white leading-none">
                                Panca Mulia Beton
                            </Link>
                            <span className="text-[10px] font-bold text-amber-500 tracking-widest uppercase mt-0.5">Ready Mix System</span>
                        </div>
                    </div>
                    <div className="flex gap-6 items-center">
                        <Link to="/" className="text-gray-300 hover:text-amber-500 transition-colors flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                            <HomeIcon className="w-4 h-4" /> Beranda
                        </Link>

                        {user && (user.peran || user.role) !== 'customer' && (
                            <Link to="/staff/dashboard" className="text-gray-300 hover:text-amber-500 transition-colors flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                                <LayoutDashboard className="w-4 h-4" /> Dashboard
                            </Link>
                        )}

                        {!user ? (
                            <Link to="/login" className="text-gray-900 bg-amber-500 hover:bg-amber-400 transition-colors flex items-center gap-2 text-sm font-black uppercase tracking-wider px-5 py-2.5 rounded-sm border-b-4 border-amber-700 active:border-b-0 active:translate-y-1">
                                <UserCircle className="w-5 h-5" /> Login Portal
                            </Link>
                        ) : (
                            <div className="flex items-center gap-4 border-l-2 border-gray-700 pl-6">
                                <span className="text-sm font-black text-amber-500 uppercase">{user.nama || user.name}</span>
                                <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500 font-bold uppercase tracking-wider transition-colors">Keluar</button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

const PublicLayout = ({ children }) => {
    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 font-[Outfit] flex flex-col">
            <Navigation />
            <main className="flex-1">
                {children}
            </main>
        </div>
    );
};

export default function App() {
    return (
        <AuthProvider>
            <Router>
                <Routes>
                    {/* Public Routes — Home & Login have their own built-in layout */}
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/portal/*" element={<CustomerPortal />} />
                    <Route path="/track/company/:npwp" element={<CompanyTrackingPortal />} />
                    <Route path="/track/:id" element={<TrackingPortal />} />

                    {/* Staff Routes — ALL roles excluding anonymous */}
                    <Route path="/staff" element={
                        <ProtectedRoute allowedRoles={['owner', 'super_admin', 'admin_sales', 'admin_keuangan', 'tim_produksi', 'tim_lapangan']}>
                            <StaffLayout />
                        </ProtectedRoute>
                    }>
                        {/* Dashboard Utama */}
                        <Route path="dashboard" element={<StaffDashboard />} />

                        {/* Super Admin */}
                        <Route path="manage-users" element={<ManageUsers />} />
                        <Route path="concrete-grades" element={<ConcreteGrades />} />
                        <Route path="manage-vehicles" element={<ManageVehicles />} />
                        <Route path="system-params" element={<SystemParams />} />
                        <Route path="global-reports" element={<GlobalReports />} />

                        {/* Sales */}
                        <Route path="orders/create" element={<OrderCreate />} />
                        <Route path="orders" element={<OrderList />} />
                        <Route path="customers" element={<CustomerList />} />

                        {/* Keuangan */}
                        <Route path="finance/verification" element={<FinancialVerification />} />
                        <Route path="finance/collective" element={<FinanceCollectiveBilling />} />
                        <Route path="finance/inventory" element={<FinanceInventory />} />
                        <Route path="finance/reports" element={<FinanceReports />} />
                        <Route path="finance/stock-reports" element={<StockReports />} />
                        <Route path="finance/order-report" element={<OrderReport />} />

                        {/* Produksi */}
                        <Route path="production-incoming" element={<ProductionIncoming />} />
                        <Route path="produksi-orders" element={<ProductionOrderMonitor />} />
                        <Route path="production-history" element={<ProductionHistory />} />
                        <Route path="inventory" element={<InventoryMonitor />} />
                        <Route path="purchase-requests" element={<PurchaseRequestMonitor />} />
                        <Route path="laporan-stok" element={<LaporanStok />} />

                        {/* Lapangan */}
                        <Route path="delivery-history" element={<DeliveryMonitor />} />
                        <Route path="survey-lapangan" element={<SurveyMonitor />} />
                    </Route>
                </Routes>
            </Router>
        </AuthProvider>
    );
}
