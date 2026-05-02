import React, { useEffect, useState, useCallback } from 'react';
import api from '../../utils/api';
import { exportToExcel } from '../../utils/exportExcel';
import Swal from 'sweetalert2';
import { BarChart3, Calendar, RefreshCw, DownloadCloud, Package, TrendingDown, TrendingUp, AlertTriangle, ChevronDown, Edit3 } from 'lucide-react';

const css = `
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes spin{to{transform:rotate(360deg)}}
input[type="date"]:focus,input[type="month"]:focus,select:focus{border-color:#f59e0b!important;box-shadow:0 0 0 3px rgba(245,158,11,0.1)!important;outline:none!important;}
`;
const fmt  = v => Number(v || 0).toLocaleString('id-ID');
const fmtR = v => `Rp ${Number(v || 0).toLocaleString('id-ID')}`;
const inputStyle = { background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '8px 14px', fontSize: '13px', fontWeight: 600, color: '#0f172a', outline: 'none', transition: 'all 0.2s' };

function Panel({ children, style = {} }) {
    return <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', ...style }}>{children}</div>;
}
function PanelHeader({ icon: Icon, title, color = '#f59e0b', children }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 22px', borderBottom: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: `${color}14`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={16} color={color} />
                </div>
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{title}</span>
            </div>
            {children}
        </div>
    );
}

function StatCard({ label, value, sub, color = '#f59e0b', icon: Icon }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: `${color}12`, border: `1px solid ${color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={20} color={color} />
            </div>
            <div>
                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '3px' }}>{label}</div>
                <div style={{ fontSize: '20px', fontWeight: 900, color: '#0f172a', lineHeight: 1 }}>{value}</div>
                {sub && <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px' }}>{sub}</div>}
            </div>
        </div>
    );
}

export default function LaporanStok() {
    const [mode, setMode]       = useState('harian'); // 'harian' | 'bulanan'
    const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
    const [bulan, setBulan]     = useState(new Date().toISOString().slice(0, 7));
    const [data, setData]       = useState(null);
    const [loading, setLoading] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            if (mode === 'harian') {
                const res = await api.get(`/laporan-stok/harian?tanggal=${tanggal}`);
                setData(res.data);
            } else {
                const res = await api.get(`/laporan-stok/bulanan?bulan=${bulan}`);
                setData(res.data);
            }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [mode, tanggal, bulan]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleExport = () => {
        if (!data?.laporan) return;
        const cols = [
            { header: 'Bahan Baku', key: 'nama' },
            { header: 'Satuan', key: 'satuan' },
            { header: 'Stok Awal', key: 'stok_awal' },
            { header: 'Masuk', key: 'masuk' },
            { header: 'Keluar', key: 'keluar' },
            { header: 'Stok Akhir', key: 'stok_akhir' },
        ];
        const label = mode === 'harian' ? tanggal : bulan;
        exportToExcel(data.laporan, cols, `Laporan_Stok_${label}`, 'Stok');
    };

    const handleOpname = async () => {
        if (!data?.laporan || data.laporan.length === 0) return Swal.fire('Error', 'Data bahan baku belum termuat.', 'error');
        
        const options = {};
        data.laporan.forEach(r => options[r.nama] = `${r.nama} (Stok: ${r.stok_akhir} ${r.satuan})`);

        const { value: selectedBahan } = await Swal.fire({
            title: 'Penyesuaian Stok (Opname)',
            input: 'select',
            inputOptions: options,
            inputPlaceholder: 'Pilih Bahan Baku',
            showCancelButton: true,
            confirmButtonColor: '#f59e0b',
        });

        if (!selectedBahan) return;

        const currentStok = data.laporan.find(r => r.nama === selectedBahan)?.stok_akhir || 0;

        const { value: formValues } = await Swal.fire({
            title: `Opname ${selectedBahan}`,
            html: `
                <div style="text-align: left;">
                    <label style="font-size: 12px; font-weight: 700; color: #64748b;">Stok Aktual (Real di Lapangan):</label>
                    <input id="swal-stok" type="number" step="0.01" class="swal2-input" placeholder="Misal: 1000" style="margin-top: 5px; width: 100%; box-sizing: border-box;">
                    <div style="font-size: 11px; color: #94a3b8; margin-top: 5px; margin-bottom: 15px;">Stok di sistem saat ini: <b>${currentStok}</b></div>
                    
                    <label style="font-size: 12px; font-weight: 700; color: #64748b;">Alasan Penyesuaian:</label>
                    <input id="swal-alasan" type="text" class="swal2-input" placeholder="Misal: Tumpahan, Susut Cuaca, Error Timbangan" style="margin-top: 5px; width: 100%; box-sizing: border-box;">
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Simpan Opname',
            confirmButtonColor: '#f59e0b',
            preConfirm: () => {
                const stok = document.getElementById('swal-stok').value;
                const alasan = document.getElementById('swal-alasan').value;
                if (!stok || isNaN(stok)) { Swal.showValidationMessage('Stok aktual harus diisi dengan angka'); return false; }
                if (!alasan) { Swal.showValidationMessage('Alasan wajib diisi'); return false; }
                return { jumlah_aktual: parseFloat(stok), alasan };
            }
        });

        if (!formValues) return;

        try {
            Swal.fire({ title: 'Menyimpan...', didOpen: () => Swal.showLoading() });
            await api.post('/laporan-stok/opname', {
                nama_bahan: selectedBahan,
                jumlah_aktual: formValues.jumlah_aktual,
                alasan: formValues.alasan
            });
            Swal.fire('Berhasil!', 'Stok berhasil disesuaikan dengan kondisi aktual.', 'success');
            fetchData();
        } catch (error) {
            Swal.fire('Gagal', error.response?.data?.message || 'Terjadi kesalahan sistem.', 'error');
        }
    };

    const laporan   = data?.laporan || [];
    const pengadaan = data?.pengadaan || [];
    const totalMasuk  = laporan.reduce((s, r) => s + r.masuk, 0);
    const totalKeluar = laporan.reduce((s, r) => s + r.keluar, 0);
    const itemKritis  = laporan.filter(r => r.stok_akhir <= r.stok_minimum).length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Laporan Stok</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Pantau pergerakan bahan baku — harian dan bulanan</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button onClick={fetchData} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={handleOpname} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#0f172a', transition: 'all 0.2s' }}>
                        <Edit3 size={13} /> Penyesuaian Stok (Opname)
                    </button>
                    <button onClick={handleExport} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.25)', transition: 'all 0.2s' }}>
                        <DownloadCloud size={13} /> Export Excel
                    </button>
                </div>
            </div>

            {/* Mode switch + filter */}
            <Panel>
                <div style={{ padding: '16px 22px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {/* Tab */}
                    <div style={{ display: 'flex', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '3px', gap: '2px' }}>
                        {[['harian', 'Laporan Harian'], ['bulanan', 'Rekap Bulanan']].map(([val, label]) => (
                            <button key={val} onClick={() => setMode(val)}
                                style={{ padding: '7px 18px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 800, transition: 'all 0.2s',
                                    background: mode === val ? 'linear-gradient(135deg,#f59e0b,#d97706)' : 'transparent',
                                    color: mode === val ? '#0f172a' : '#64748b' }}>
                                {label}
                            </button>
                        ))}
                    </div>

                    {/* Date picker */}
                    {mode === 'harian' ? (
                        <input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)}
                            style={{ ...inputStyle, cursor: 'pointer' }} />
                    ) : (
                        <input type="month" value={bulan} onChange={e => setBulan(e.target.value)}
                            style={{ ...inputStyle, cursor: 'pointer' }} />
                    )}

                    {loading && <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: '2px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />}
                </div>
            </Panel>

            {/* KPI Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                <StatCard label="Total Masuk"   value={fmt(totalMasuk)}  color="#10b981" icon={TrendingUp}   sub="Semua bahan baku" />
                <StatCard label="Total Keluar"  value={fmt(totalKeluar)} color="#ef4444" icon={TrendingDown}  sub="Pemakaian produksi" />
                <StatCard label="Item Kritis"   value={itemKritis}       color={itemKritis > 0 ? '#ef4444' : '#10b981'} icon={AlertTriangle} sub={itemKritis > 0 ? 'Perlu pengadaan' : 'Semua aman'} />
            </div>

            {/* Alert stok kritis */}
            {laporan.filter(r => r.stok_akhir <= 0).length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderLeft: '4px solid #ef4444', borderRadius: '14px', padding: '14px 20px', display: 'flex', gap: '10px' }}>
                    <AlertTriangle size={18} color="#dc2626" style={{ flexShrink: 0 }} />
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#991b1b' }}>Bahan Baku Habis!</div>
                        <div style={{ fontSize: '12px', color: '#b91c1c', marginTop: '2px' }}>
                            {laporan.filter(r => r.stok_akhir <= 0).map(r => r.nama).join(', ')} — stok mencapai 0. Segera buat pengajuan pembelian.
                        </div>
                    </div>
                </div>
            )}

            {/* Tabel Laporan */}
            <Panel>
                <PanelHeader icon={Package} title={mode === 'harian' ? `Mutasi Stok — ${tanggal}` : `Rekap Stok — ${bulan}`} color="#f59e0b">
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>{laporan.length} bahan baku</span>
                </PanelHeader>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                        <thead>
                            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                {['Bahan Baku', 'Satuan', 'Stok Awal', 'Masuk (+)', 'Keluar (−)', 'Stok Akhir', 'Status'].map(h => (
                                    <th key={h} style={{ padding: '12px 16px', textAlign: h === 'Bahan Baku' ? 'left' : 'right', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {laporan.length === 0 ? (
                                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '48px', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>
                                    {loading ? 'Memuat data...' : 'Tidak ada data untuk periode ini.'}
                                </td></tr>
                            ) : laporan.map(r => {
                                const isKritis = r.stok_akhir <= (r.stok_minimum || 0);
                                const isHabis  = r.stok_akhir <= 0;
                                return (
                                    <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '14px 16px', fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{r.nama}</td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '12px', color: '#94a3b8', fontWeight: 600 }}>{r.satuan}</td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 700, color: '#475569' }}>{fmt(r.stok_awal)}</td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 800, color: r.masuk > 0 ? '#10b981' : '#cbd5e1' }}>
                                            {r.masuk > 0 ? `+${fmt(r.masuk)}` : '—'}
                                        </td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 800, color: r.keluar > 0 ? '#ef4444' : '#cbd5e1' }}>
                                            {r.keluar > 0 ? `−${fmt(r.keluar)}` : '—'}
                                        </td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right', fontSize: '15px', fontWeight: 900, color: isHabis ? '#dc2626' : isKritis ? '#d97706' : '#0f172a' }}>
                                            {fmt(r.stok_akhir)}
                                        </td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                                            <span style={{ fontSize: '10px', fontWeight: 700, borderRadius: '100px', padding: '3px 10px', whiteSpace: 'nowrap',
                                                background: isHabis ? '#fef2f2' : isKritis ? '#fffbeb' : '#f0fdf4',
                                                border: `1px solid ${isHabis ? '#fca5a5' : isKritis ? '#fcd34d' : '#86efac'}`,
                                                color: isHabis ? '#dc2626' : isKritis ? '#d97706' : '#16a34a' }}>
                                                {isHabis ? 'Habis' : isKritis ? 'Kritis' : 'Aman'}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        {laporan.length > 0 && (
                            <tfoot>
                                <tr style={{ background: '#f8fafc', borderTop: '2px solid #e2e8f0' }}>
                                    <td colSpan={2} style={{ padding: '13px 16px', fontSize: '12px', fontWeight: 800, color: '#475569' }}>Total</td>
                                    <td style={{ padding: '13px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 900, color: '#0f172a' }}>—</td>
                                    <td style={{ padding: '13px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 900, color: '#10b981' }}>+{fmt(totalMasuk)}</td>
                                    <td style={{ padding: '13px 16px', textAlign: 'right', fontSize: '13px', fontWeight: 900, color: '#ef4444' }}>−{fmt(totalKeluar)}</td>
                                    <td colSpan={2} style={{ padding: '13px 16px' }} />
                                </tr>
                            </tfoot>
                        )}
                    </table>
                </div>
            </Panel>

            {/* Tabel Pengadaan (hanya mode bulanan) */}
            {mode === 'bulanan' && (
                <Panel>
                    <PanelHeader icon={BarChart3} title="Pengadaan Bahan Baku Bulan Ini" color="#3b82f6">
                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>{pengadaan.length} transaksi</span>
                    </PanelHeader>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '500px' }}>
                            <thead>
                                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                    {['Tanggal', 'Bahan Baku', 'Supplier', 'Jumlah Diterima', 'Total Harga'].map(h => (
                                        <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '10px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {pengadaan.length === 0 ? (
                                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: '#94a3b8', fontSize: '13px' }}>Tidak ada pengadaan bulan ini</td></tr>
                                ) : pengadaan.map((p, i) => (
                                    <tr key={i} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '13px 16px', fontSize: '12px', color: '#64748b' }}>
                                            {new Date(p.tiba_pada).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </td>
                                        <td style={{ padding: '13px 16px', fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{p.nama_bahan}</td>
                                        <td style={{ padding: '13px 16px', fontSize: '12px', color: '#64748b' }}>{p.nama_supplier || '—'}</td>
                                        <td style={{ padding: '13px 16px', fontSize: '13px', fontWeight: 700, color: '#10b981' }}>+{fmt(p.jumlah_diterima)}</td>
                                        <td style={{ padding: '13px 16px', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{fmtR(p.harga_total)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Panel>
            )}
        </div>
    );
}
