import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import { 
    Download, FileText, Activity, TrendingUp, Wallet, Package, 
    ShoppingBag, RefreshCw, Users, Crown, ChevronRight, BarChart3, TrendingDown 
} from 'lucide-react';
import { formatRupiah, exportToExcel, formatTanggal } from '../../utils/exportExcel';
import Swal from 'sweetalert2';

const css = `
@keyframes fadeUp { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: translateY(0) } }
@keyframes spin { to { transform: rotate(360deg) } }
@keyframes growUp { from { height: 0% } to { height: var(--target-height) } }
.scrollbar-hide::-webkit-scrollbar { display: none; }
.scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
`;

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
        >{children}</div>
    );
}

export default function GlobalReports() {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    // Export States
    const [salesFrom, setSalesFrom] = useState('');
    const [salesTo, setSalesTo] = useState('');
    
    // Top Pelanggan States
    const [topPelanggan, setTopPelanggan] = useState([]);
    const [topLoading, setTopLoading] = useState(false);
    const [topFrom, setTopFrom] = useState('');
    const [topTo, setTopTo] = useState('');

    // Mutasi Stok States
    const [mutasiLog, setMutasiLog] = useState([]);

    useEffect(() => {
        fetchDashboardData();
        fetchTopPelanggan();
        fetchMutasi();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const res = await api.get('/dashboard');
            setStats(res.data || {});
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const fetchTopPelanggan = async (from = '', to = '') => {
        setTopLoading(true);
        try {
            let url = '/superadmin/laporan/penjualan';
            const params = [];
            if (from) params.push(`dari=${from}`);
            if (to)   params.push(`sampai=${to}`);
            if (params.length) url += '?' + params.join('&');
            const res = await api.get(url);
            
            // Agregasi per pelanggan
            const map = {};
            (res.data || []).forEach(o => {
                const key = o.pelanggan_id || o.nama_pelanggan;
                const totalHarga = parseFloat(o.volume_m3 || 0) * parseFloat(o.harga_snapshot_per_m3 || 0);
                if (!map[key]) map[key] = { nama: o.nama_pelanggan, tipe: o.tipe, nama_perusahaan: o.nama_perusahaan, order_count: 0, total_volume: 0, total_nilai: 0 };
                map[key].order_count++;
                map[key].total_volume += parseFloat(o.volume_m3 || 0);
                map[key].total_nilai  += totalHarga;
            });
            const sorted = Object.values(map).sort((a, b) => b.total_nilai - a.total_nilai).slice(0, 10);
            setTopPelanggan(sorted);
        } catch (e) { 
            console.error(e); 
        } finally { 
            setTopLoading(false); 
        }
    };

    const fetchMutasi = async () => {
        try {
            const res = await api.get('/superadmin/laporan/stok');
            setMutasiLog(res.data?.mutasi || []);
        } catch (e) { console.error(e); }
    };

    const handleDownload = async (type) => {
        try {
            Swal.fire({ title: 'Menyiapkan Laporan...', didOpen: () => Swal.showLoading() });
            if (type === 'Penjualan') {
                const res = await api.get(`/superadmin/laporan/penjualan?dari=${salesFrom}&sampai=${salesTo}`);
                exportToExcel(res.data, [
                    { header: 'ID Pesanan', key: 'id' },
                    { header: 'Tanggal', key: 'dibuat_pada', formatter: formatTanggal },
                    { header: 'Pelanggan', key: 'nama_pelanggan' },
                    { header: 'Proyek', key: 'nama_proyek' },
                    { header: 'Mutu', key: 'kode_mutu' },
                    { header: 'Volume', key: 'volume_m3', formatter: v => `${v} m³` },
                    { header: 'Total Harga', key: 'id', formatter: (v, o) => formatRupiah(parseFloat(o.volume_m3 || 0) * parseFloat(o.harga_snapshot_per_m3 || 0)) },
                    { header: 'Terbayar', key: 'total_terbayar', formatter: v => formatRupiah(v || 0) },
                    { header: 'Status', key: 'status', formatter: v => v.replace(/_/g, ' ').toUpperCase() },
                ], `Laporan_Penjualan_${salesFrom || 'All'}_${salesTo || 'Now'}`, 'Penjualan');
            } else {
                const { bahan } = (await api.get('/superadmin/laporan/stok')).data;
                exportToExcel(bahan, [
                    { header: 'Nama Material', key: 'nama' },
                    { header: 'Stok Saat Ini', key: 'stok_saat_ini' },
                    { header: 'Satuan', key: 'satuan' },
                    { header: 'Min Stok', key: 'stok_minimum' },
                ], 'Laporan_Stok_Material', 'Material');
            }
            Swal.fire('Berhasil!', 'Laporan berhasil diunduh.', 'success');
        } catch (e) {
            console.error(e); Swal.fire('Gagal', 'Gagal mengunduh laporan.', 'error');
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Menyusun Executive Summary...</span>
        </div>
    );

    const s = stats?.summary || {};
    const trend = stats?.revenue_trend || [];
    const maxTrendValue = trend.length > 0 ? Math.max(...trend.map(t => parseFloat(t.total))) : 1;
    const popular = stats?.popular_grades || [];
    
    // Hitung pertumbuhan bulan ini vs bulan lalu
    const revGrowth = s.last_month_revenue ? ((s.monthly_revenue - s.last_month_revenue) / s.last_month_revenue) * 100 : 0;
    const isRevUp = revGrowth >= 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out', paddingBottom: '40px' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Laporan Global & Analitik</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Executive Dashboard Panca Mulia Beton</p>
                </div>
                <button onClick={fetchDashboardData} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '8px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <RefreshCw size={14} /> Refresh Data
                </button>
            </div>

            {/* ── METRICS GRID ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                {/* 1. Pendapatan Total Lunas */}
                <Panel>
                    <div style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <TrendingUp size={18} color="#10b981" />
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Lunas</span>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>{formatRupiah(s.total_revenue || 0)}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 700, color: isRevUp ? '#16a34a' : '#ef4444', display: 'flex', alignItems: 'center', gap: '2px', background: isRevUp ? '#f0fdf4' : '#fef2f2', padding: '2px 6px', borderRadius: '4px' }}>
                                {isRevUp ? <TrendingUp size={12}/> : <TrendingDown size={12}/>} {Math.abs(revGrowth).toFixed(1)}%
                            </span>
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>vs bulan lalu</span>
                        </div>
                    </div>
                </Panel>

                {/* 2. Outstanding Piutang */}
                <Panel>
                    <div style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Wallet size={18} color="#f59e0b" />
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Piutang Termin</span>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>{formatRupiah(s.total_piutang || 0)}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                            <strong style={{ color: '#d97706' }}>{s.pending_payment}</strong> pesanan belum dilunasi
                        </div>
                    </div>
                </Panel>

                {/* 3. Volume Terkirim */}
                <Panel>
                    <div style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Package size={18} color="#3b82f6" />
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Volume Beton</span>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>{Number(s.total_volume || 0).toLocaleString('id-ID')} <span style={{ fontSize: '16px', color: '#64748b' }}>m³</span></div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}>Total kubikasi dari <strong style={{ color: '#3b82f6' }}>{s.completed}</strong> pesanan selesai</div>
                    </div>
                </Panel>

                {/* 4. Customer Growth */}
                <Panel>
                    <div style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                            <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'rgba(139,92,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Users size={18} color="#8b5cf6" />
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Pelanggan</span>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>{s.total_customers || 0}</div>
                        <div style={{ fontSize: '11px', color: '#94a3b8' }}><strong style={{ color: '#8b5cf6' }}>+{s.new_customers_month}</strong> pelanggan baru bulan ini</div>
                    </div>
                </Panel>
            </div>

            {/* ── VISUAL ANALYTICS ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '20px' }}>
                
                {/* Tren Pendapatan 6 Bulan (Static Bar) */}
                <Panel style={{ gridColumn: 'span 2' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><BarChart3 size={16} color="#10b981" /></div>
                        <div>
                            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Tren Pendapatan Lunas (6 Bulan)</div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>Fluktuasi uang masuk berdasarkan bulan</div>
                        </div>
                    </div>
                    <div style={{ padding: '30px 24px 20px', display: 'flex', alignItems: 'flex-end', gap: '12px', height: '240px', overflowX: 'auto', background: '#fafafa' }} className="scrollbar-hide">
                        {trend.length === 0 ? (
                            <div style={{ width: '100%', textAlign: 'center', color: '#cbd5e1', fontSize: '13px', alignSelf: 'center' }}>Belum ada data pendapatan.</div>
                        ) : trend.map((t, i) => {
                            const val = parseFloat(t.total);
                            const heightPct = Math.max((val / maxTrendValue) * 100, 5); // min 5% agar bar terlihat
                            const [year, month] = t.bulan.split('-');
                            const monthName = new Date(year, month - 1).toLocaleString('id-ID', { month: 'short' });
                            return (
                                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', minWidth: '60px' }}>
                                    <div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center', flex: 1, alignItems: 'flex-end' }}>
                                        {/* Tooltip on hover is possible with pure css, but we keep it simple here */}
                                        <div style={{ fontSize: '10px', fontWeight: 800, color: '#0f172a', position: 'absolute', top: '-22px', whiteSpace: 'nowrap' }}>
                                            {formatRupiah(val).replace(',00', '')}
                                        </div>
                                        <div style={{ 
                                            width: '100%', maxWidth: '40px', background: 'linear-gradient(to top, #10b981, #34d399)', 
                                            borderRadius: '6px 6px 0 0', boxShadow: '0 4px 10px rgba(16,185,129,0.2)',
                                            '--target-height': `${heightPct}%`, animation: 'growUp 1s ease-out forwards' 
                                        }}></div>
                                    </div>
                                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b' }}>{monthName} '{year.slice(2)}</div>
                                </div>
                            );
                        })}
                    </div>
                </Panel>

                {/* Popular Grades */}
                <Panel>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Activity size={16} color="#3b82f6" /></div>
                        <div>
                            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Mutu Terlaris</div>
                            <div style={{ fontSize: '12px', color: '#94a3b8' }}>Top 5 Mutu Beton (Selesai)</div>
                        </div>
                    </div>
                    <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {popular.length === 0 ? (
                            <div style={{ textAlign: 'center', color: '#cbd5e1', fontSize: '13px' }}>Belum ada data pesanan selesai.</div>
                        ) : popular.map((p, i) => {
                            const maxVol = Math.max(...popular.map(x => parseFloat(x.total_vol)));
                            const pct = (parseFloat(p.total_vol) / maxVol) * 100;
                            return (
                                <div key={i}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                        <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{p.kode_mutu}</div>
                                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#3b82f6' }}>{Number(p.total_vol).toLocaleString()} m³ <span style={{ color: '#94a3b8', fontSize: '11px', fontWeight: 500 }}>({p.count} psn)</span></div>
                                    </div>
                                    <div style={{ width: '100%', height: '8px', background: '#f1f5f9', borderRadius: '100px', overflow: 'hidden' }}>
                                        <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #3b82f6, #60a5fa)', borderRadius: '100px', transition: 'width 1s ease-out' }}></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Panel>
            </div>

            {/* ── DATA TABLES ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
                
                {/* Top Pelanggan */}
                <Panel style={{ gridColumn: '1 / -1' }}>
                    <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(245,158,11,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Crown size={16} color="#f59e0b" />
                            </div>
                            <div>
                                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Top 10 Pelanggan</div>
                                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Berdasarkan total kontribusi penjualan</div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                            <input type="date" value={topFrom} onChange={e => setTopFrom(e.target.value)} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '7px 12px', fontSize: '12px', fontWeight: 600, color: '#475569', outline: 'none' }} />
                            <span style={{ color: '#94a3b8', fontSize: '12px' }}>–</span>
                            <input type="date" value={topTo} onChange={e => setTopTo(e.target.value)} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '7px 12px', fontSize: '12px', fontWeight: 600, color: '#475569', outline: 'none' }} />
                            <button onClick={() => fetchTopPelanggan(topFrom, topTo)} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#f59e0b', border: 'none', borderRadius: '8px', padding: '7px 14px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a' }}>
                                <RefreshCw size={11} /> Filter
                            </button>
                        </div>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                            <thead>
                                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                    {['Rank', 'Nama / Perusahaan', 'Tipe', 'Jumlah Order', 'Total Volume', 'Total Nilai'].map(h => (
                                        <th key={h} style={{ padding: '11px 16px', textAlign: 'left', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {topLoading ? (
                                    <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>Memuat...</td></tr>
                                ) : topPelanggan.length === 0 ? (
                                    <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>Belum ada data pelanggan</td></tr>
                                ) : topPelanggan.map((c, i) => (
                                    <tr key={i} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }} onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '13px 16px' }}><div style={{ width: '28px', height: '28px', borderRadius: '8px', background: i < 3 ? 'linear-gradient(135deg,#f59e0b,#d97706)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '13px', color: i < 3 ? '#fff' : '#64748b', boxShadow: i < 3 ? '0 2px 8px rgba(245,158,11,0.3)' : 'none' }}>{i+1}</div></td>
                                        <td style={{ padding: '13px 16px' }}>
                                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{c.tipe === 'perusahaan' && c.nama_perusahaan ? c.nama_perusahaan : c.nama}</div>
                                            {c.tipe === 'perusahaan' && c.nama_perusahaan && <div style={{ fontSize: '11px', color: '#94a3b8' }}>PIC: {c.nama}</div>}
                                        </td>
                                        <td style={{ padding: '13px 16px' }}><span style={{ fontSize: '10px', fontWeight: 700, borderRadius: '6px', padding: '3px 8px', background: c.tipe === 'perusahaan' ? '#eff6ff' : '#f0fdf4', border: `1px solid ${c.tipe === 'perusahaan' ? '#bfdbfe' : '#86efac'}`, color: c.tipe === 'perusahaan' ? '#2563eb' : '#16a34a' }}>{c.tipe === 'perusahaan' ? 'Perusahaan' : 'Perorangan'}</span></td>
                                        <td style={{ padding: '13px 16px', fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{c.order_count}</td>
                                        <td style={{ padding: '13px 16px', fontSize: '13px', fontWeight: 700, color: '#475569' }}>{Number(c.total_volume).toLocaleString()} m³</td>
                                        <td style={{ padding: '13px 16px', fontSize: '14px', fontWeight: 900, color: '#10b981' }}>{formatRupiah(c.total_nilai)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Panel>

                {/* Audit Mutasi Stok */}
                <Panel>
                    <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Activity size={16} color="#6366f1" />
                        </div>
                        <div>
                            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Log Audit Material</div>
                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>Aktivitas keluar/masuk bahan baku gudang</div>
                        </div>
                    </div>
                    <div style={{ padding: '16px 22px', maxHeight: '350px', overflowY: 'auto' }} className="scrollbar-hide">
                        {mutasiLog.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '20px', color: '#94a3b8', fontSize: '12px' }}>Belum ada histori stok.</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                {mutasiLog.slice(0, 15).map(m => {
                                    const isMasuk = m.jenis_mutasi === 'masuk';
                                    return (
                                        <div key={m.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isMasuk ? '#10b981' : '#f59e0b', marginTop: '6px', boxShadow: `0 0 0 3px ${isMasuk ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)'}` }}></div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>{m.bahan_baku_id}</div>
                                                    <div style={{ fontSize: '12px', fontWeight: 900, color: isMasuk ? '#10b981' : '#d97706' }}>{isMasuk ? '+' : '-'}{m.jumlah}</div>
                                                </div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <div style={{ fontSize: '11px', color: '#64748b' }}>{m.keterangan || 'Penyesuaian sistem'}</div>
                                                    <div style={{ fontSize: '10px', color: '#cbd5e1' }}>{new Date(m.dibuat_pada).toLocaleString('id-ID', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}</div>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                </Panel>

                {/* Export Center */}
                <Panel>
                    <div style={{ padding: '16px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: 'rgba(236,72,153,0.1)', border: '1px solid rgba(236,72,153,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <FileText size={16} color="#ec4899" />
                        </div>
                        <div>
                            <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>Export Center</div>
                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>Unduh rekapitulasi data Excel (.xlsx)</div>
                        </div>
                    </div>
                    
                    <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                        {/* Laporan Penjualan */}
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>Histori Penjualan & Profit</div>
                            <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '12px', lineHeight: 1.5 }}>Rekap order selesai, piutang, dan profit kotor berdasarkan range tanggal yang dapat disesuaikan.</p>
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                                <input type="date" value={salesFrom} onChange={e => setSalesFrom(e.target.value)} style={{ flex: 1, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, color: '#475569', outline: 'none' }} />
                                <input type="date" value={salesTo} onChange={e => setSalesTo(e.target.value)} style={{ flex: 1, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '8px 12px', fontSize: '12px', fontWeight: 600, color: '#475569', outline: 'none' }} />
                            </div>
                            <button onClick={() => handleDownload('Penjualan')} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', background: '#0f172a', border: 'none', borderRadius: '10px', padding: '11px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#fff', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = '#f59e0b'} onMouseLeave={e => e.currentTarget.style.background = '#0f172a'}>
                                <Download size={14} /> Ekspor Penjualan
                            </button>
                        </div>

                        <div style={{ height: '1px', background: '#f1f5f9' }}></div>

                        {/* Laporan Material Gudang */}
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>Rekapitulasi Material Aktual</div>
                            <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '12px', lineHeight: 1.5 }}>Laporan posisi akhir bahan baku (Semen, Pasir, Batu Split) saat ini untuk kebutuhan pengecekan fisik gudang.</p>
                            <button onClick={() => handleDownload('Material')} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', background: '#fff', border: '2px solid #e2e8f0', borderRadius: '10px', padding: '11px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#475569', transition: 'all 0.2s' }} onMouseEnter={e => { e.currentTarget.style.borderColor = '#3b82f6'; e.currentTarget.style.color = '#2563eb'; }} onMouseLeave={e => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.color = '#475569'; }}>
                                <Download size={14} /> Ekspor Stok Material
                            </button>
                        </div>
                    </div>
                </Panel>
            </div>
        </div>
    );
}
