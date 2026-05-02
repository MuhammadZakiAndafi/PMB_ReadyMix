import React, { useEffect, useState, useCallback } from 'react';
import api from '../../utils/api';
import { exportToExcel, formatRupiah, formatTanggal } from '../../utils/exportExcel';
import { Boxes, Activity, DownloadCloud, Search, DollarSign, RefreshCw, BarChart3, TrendingDown, TrendingUp, AlertTriangle, Package, FileText, Edit3 } from 'lucide-react';
import Swal from 'sweetalert2';

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
        >{children}</div>
    );
}

function PanelHeader({ icon: Icon, title, iconColor = '#f59e0b', badge, children }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 22px', borderBottom: '1px solid #f1f5f9', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: `${iconColor}14`, border: `1px solid ${iconColor}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={16} color={iconColor} />
                </div>
                <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>{title}</span>
                {badge != null && <span style={{ fontSize: '11px', fontWeight: 700, background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b', borderRadius: '100px', padding: '2px 10px' }}>{badge}</span>}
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

function StatusBadge({ status }) {
    const map = {
        received:  { bg: '#f0fdf4', border: '#86efac', text: '#16a34a', label: 'Diterima' },
        approved:  { bg: '#eff6ff', border: '#93c5fd', text: '#2563eb', label: 'Disetujui' },
        pending:   { bg: '#fffbeb', border: '#fcd34d', text: '#d97706', label: 'Menunggu' },
        rejected:  { bg: '#fef2f2', border: '#fca5a5', text: '#dc2626', label: 'Ditolak' },
    };
    const s = map[status] || map.pending;
    return <span style={{ fontSize: '11px', fontWeight: 700, background: s.bg, border: `1px solid ${s.border}`, color: s.text, borderRadius: '100px', padding: '3px 10px', whiteSpace: 'nowrap' }}>{s.label}</span>;
}

export default function StockReports() {
    const [mainTab, setMainTab]     = useState('mutasi'); // 'mutasi' | 'ledger' | 'pengadaan'
    const [loading, setLoading]     = useState(true);

    // State Mutasi (Agregat)
    const [modeMutasi, setModeMutasi] = useState('harian');
    const [tanggal, setTanggal]       = useState(new Date().toISOString().slice(0, 10));
    const [bulan, setBulan]           = useState(new Date().toISOString().slice(0, 7));
    const [dataMutasi, setDataMutasi] = useState(null);

    // State Ledger (Buku Besar Detail)
    const [ledger, setLedger] = useState([]);
    const [startDateLedger, setStartDateLedger] = useState(new Date(new Date().setDate(1)).toISOString().slice(0,10));
    const [endDateLedger, setEndDateLedger] = useState(new Date().toISOString().slice(0,10));
    const [materialLedger, setMaterialLedger] = useState('');

    // State Pengadaan (Pembelian)
    const [requests, setRequests]   = useState([]);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate]     = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            if (mainTab === 'mutasi') {
                if (modeMutasi === 'harian') {
                    const res = await api.get(`/laporan-stok/harian?tanggal=${tanggal}`);
                    setDataMutasi(res.data);
                } else {
                    const res = await api.get(`/laporan-stok/bulanan?bulan=${bulan}`);
                    setDataMutasi(res.data);
                }
            } else if (mainTab === 'ledger') {
                let url = `/laporan-stok/mutasi?dari=${startDateLedger}&sampai=${endDateLedger}`;
                if (materialLedger) url += `&bahan_baku_id=${encodeURIComponent(materialLedger)}`;
                const res = await api.get(url);
                setLedger(res.data);
                
                // Fetch mutasi options if empty
                setDataMutasi(prev => {
                    if (!prev) {
                        api.get(`/laporan-stok/harian?tanggal=${new Date().toISOString().slice(0, 10)}`)
                            .then(resHarian => setDataMutasi(resHarian.data))
                            .catch(e => console.error(e));
                    }
                    return prev;
                });
            } else {
                const resReq = await api.get('/purchase-requests');
                const flattened = resReq.data.flatMap(r => r.items.map(i => ({
                    id: i.id || r.nomor_pengajuan,
                    nomor_pengajuan: r.nomor_pengajuan,
                    item_name: i.nama_bahan,
                    quantity: i.qty_dibeli || i.qty_diajukan,
                    unit: 'Kg/Ltr',
                    status: r.status === 'menunggu' ? 'pending' : (r.status === 'menunggu_tiba' ? 'approved' : (r.status === 'selesai' ? 'received' : r.status)),
                    requester_name: r.nama_pengaju || r.diajukan_oleh,
                    created_at: r.dibuat_pada,
                    total_cost: i.total_biaya || 0, // from purchase-requests
                    vendor_name: i.catatan && i.catatan.includes('Supplier:') ? i.catatan.split('Supplier:')[1].replace(')', '').trim() : '-', 
                    ...i
                })));
                setRequests(flattened);
            }
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, [mainTab, modeMutasi, tanggal, bulan, startDateLedger, endDateLedger, materialLedger]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const handleExport = () => {
        if (mainTab === 'mutasi') {
            if (!dataMutasi?.laporan) return;
            const cols = [
                { header: 'Bahan Baku', key: 'nama' },
                { header: 'Satuan', key: 'satuan' },
                { header: 'Stok Awal', key: 'stok_awal' },
                { header: 'Masuk', key: 'masuk' },
                { header: 'Keluar', key: 'keluar' },
                { header: 'Stok Akhir', key: 'stok_akhir' },
            ];
            const label = modeMutasi === 'harian' ? tanggal : bulan;
            exportToExcel(dataMutasi.laporan, cols, `Rekap_Mutasi_Stok_${label}`, 'Mutasi Stok');
        } else if (mainTab === 'ledger') {
            const cols = [
                { header: 'Tanggal', key: 'dibuat_pada', formatter: formatTanggal },
                { header: 'Bahan Baku', key: 'nama_bahan' },
                { header: 'Jenis Mutasi', key: 'jenis_mutasi', formatter: v => v.toUpperCase() },
                { header: 'Jumlah', key: 'jumlah' },
                { header: 'Satuan', key: 'satuan' },
                { header: 'Referensi', key: 'referensi_tipe' },
                { header: 'ID Ref', key: 'referensi_id' },
                { header: 'Dicatat Oleh', key: 'dicatat_oleh' },
            ];
            exportToExcel(ledger, cols, `Buku_Besar_Mutasi_${startDateLedger}_${endDateLedger}`, 'Buku Besar');
        } else {
            const cols = [
                { header: 'ID', key: 'id' }, { header: 'Material', key: 'item_name' },
                { header: 'Kuantitas', key: 'quantity' }, { header: 'Unit', key: 'unit' },
                { header: 'Total Biaya', key: 'total_cost', formatter: v => formatRupiah(v) },
                { header: 'Supplier', key: 'vendor_name' }, { header: 'Pemohon', key: 'requester_name' },
                { header: 'Status', key: 'status', formatter: v => v.toUpperCase() },
                { header: 'Tanggal', key: 'created_at', formatter: formatTanggal },
            ];
            exportToExcel(filteredRequests, cols, `Laporan_Pembelian_${startDate||'Awal'}_${endDate||'Akhir'}`, 'Laporan Pembelian');
        }
    };

    const handleOpname = async () => {
        if (!dataMutasi?.laporan || dataMutasi.laporan.length === 0) return Swal.fire('Error', 'Data bahan baku belum termuat.', 'error');
        
        const options = {};
        dataMutasi.laporan.forEach(r => options[r.nama] = `${r.nama} (Stok: ${r.stok_akhir} ${r.satuan})`);

        const { value: selectedBahan } = await Swal.fire({
            title: 'Penyesuaian Stok (Opname)',
            input: 'select',
            inputOptions: options,
            inputPlaceholder: 'Pilih Bahan Baku',
            showCancelButton: true,
            confirmButtonColor: '#f59e0b',
        });

        if (!selectedBahan) return;

        const currentStok = dataMutasi.laporan.find(r => r.nama === selectedBahan)?.stok_akhir || 0;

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

    const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}} input:focus,select:focus{border-color:#f59e0b!important;box-shadow:0 0 0 3px rgba(245,158,11,0.1)!important;outline:none!important;}`;
    const inputStyle = { background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: 600, color: '#0f172a', outline: 'none', transition: 'all 0.2s', boxSizing: 'border-box', width: '100%', fontFamily: "'Outfit', sans-serif" };
    const fmt  = v => Number(v || 0).toLocaleString('id-ID');

    const filteredRequests = requests.filter(req => {
        const matchSearch = req.item_name.toLowerCase().includes(searchTerm.toLowerCase()) || (req.vendor_name||'').toLowerCase().includes(searchTerm.toLowerCase());
        if (!startDate && !endDate) return matchSearch;
        const date  = new Date(req.created_at);
        const start = startDate ? new Date(startDate) : new Date('1970-01-01');
        const end   = endDate   ? new Date(endDate + 'T23:59:59') : new Date('2099-12-31');
        return matchSearch && date >= start && date <= end;
    });

    const totalExpenditure = filteredRequests
        .filter(r => r.status === 'approved' || r.status === 'received')
        .reduce((s, r) => s + (Number(r.total_cost)||0), 0);

    const laporan   = dataMutasi?.laporan || [];
    const totalMasuk  = laporan.reduce((s, r) => s + r.masuk, 0);
    const totalKeluar = laporan.reduce((s, r) => s + r.keluar, 0);
    const itemKritis  = laporan.filter(r => r.stok_akhir <= (r.stok_minimum || 0)).length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.4s ease-out', paddingBottom: '20px' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Laporan Stok & Pembelian</h1>
                    <p style={{ fontSize: '13px', color: '#64748b' }}>Pantau rekap, rincian keluar masuk stok, dan audit pengadaan</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={fetchData} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={handleOpname} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#0f172a', transition: 'all 0.2s' }}>
                        <Edit3 size={13} /> Penyesuaian Stok
                    </button>
                    <button onClick={handleExport} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.25)', transition: 'all 0.2s' }}>
                        <DownloadCloud size={13} /> Export Excel
                    </button>
                </div>
            </div>

            {/* Main Tabs */}
            <div style={{ display: 'flex', gap: '12px', borderBottom: '2px solid #e2e8f0', paddingBottom: '2px', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <button onClick={() => setMainTab('mutasi')} style={{ padding: '10px 20px', fontSize: '14px', fontWeight: 800, background: 'transparent', border: 'none', borderBottom: mainTab === 'mutasi' ? '3px solid #f59e0b' : '3px solid transparent', color: mainTab === 'mutasi' ? '#0f172a' : '#64748b', cursor: 'pointer', transition: 'all 0.2s', whiteSpace: 'nowrap' }}>
                    Rekap Total Mutasi
                </button>
                <button onClick={() => setMainTab('ledger')} style={{ padding: '10px 20px', fontSize: '14px', fontWeight: 800, background: 'transparent', border: 'none', borderBottom: mainTab === 'ledger' ? '3px solid #f59e0b' : '3px solid transparent', color: mainTab === 'ledger' ? '#0f172a' : '#64748b', cursor: 'pointer', transition: 'all 0.2s', whiteSpace: 'nowrap' }}>
                    Buku Besar (Rincian Mutasi)
                </button>
                <button onClick={() => setMainTab('pengadaan')} style={{ padding: '10px 20px', fontSize: '14px', fontWeight: 800, background: 'transparent', border: 'none', borderBottom: mainTab === 'pengadaan' ? '3px solid #f59e0b' : '3px solid transparent', color: mainTab === 'pengadaan' ? '#0f172a' : '#64748b', cursor: 'pointer', transition: 'all 0.2s', whiteSpace: 'nowrap' }}>
                    Laporan Pembelian & Audit
                </button>
            </div>

            {loading && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Memuat laporan...</span>
                </div>
            )}

            {!loading && mainTab === 'mutasi' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.3s ease-out' }}>
                    <Panel>
                        <div style={{ padding: '16px 22px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '3px', gap: '2px' }}>
                                {[['harian', 'Laporan Harian'], ['bulanan', 'Rekap Bulanan']].map(([val, label]) => (
                                    <button key={val} onClick={() => setModeMutasi(val)}
                                        style={{ padding: '7px 18px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: 800, transition: 'all 0.2s',
                                            background: modeMutasi === val ? 'linear-gradient(135deg,#f59e0b,#d97706)' : 'transparent',
                                            color: modeMutasi === val ? '#0f172a' : '#64748b' }}>
                                        {label}
                                    </button>
                                ))}
                            </div>
                            {modeMutasi === 'harian' ? (
                                <input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} style={{ ...inputStyle, width: 'auto', padding: '7px 14px' }} />
                            ) : (
                                <input type="month" value={bulan} onChange={e => setBulan(e.target.value)} style={{ ...inputStyle, width: 'auto', padding: '7px 14px' }} />
                            )}
                        </div>
                    </Panel>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                        <StatCard label="Total Barang Masuk"  value={fmt(totalMasuk)}  color="#10b981" icon={TrendingUp}   sub="Dari pengadaan / pembelian" />
                        <StatCard label="Total Barang Keluar" value={fmt(totalKeluar)} color="#ef4444" icon={TrendingDown}  sub="Penggunaan untuk produksi" />
                        <StatCard label="Material Kritis"   value={itemKritis}       color={itemKritis > 0 ? '#ef4444' : '#10b981'} icon={AlertTriangle} sub={itemKritis > 0 ? 'Perlu tindakan pembelian' : 'Stok dalam batas aman'} />
                    </div>

                    <Panel>
                        <PanelHeader icon={Package} title={modeMutasi === 'harian' ? `Rekap Mutasi Keluar Masuk — ${tanggal}` : `Rekap Penggunaan & Pemasukan — ${bulan}`} color="#3b82f6">
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>{laporan.length} item material</span>
                        </PanelHeader>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                                <thead>
                                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                        {['Bahan Baku', 'Satuan', 'Stok Awal', 'Masuk (Pembelian)', 'Keluar (Produksi)', 'Sisa Stok Akhir', 'Status'].map(h => (
                                            <th key={h} style={{ padding: '12px 16px', textAlign: h === 'Bahan Baku' ? 'left' : 'right', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {laporan.length === 0 ? (
                                        <tr><td colSpan={7} style={{ textAlign: 'center', padding: '48px', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>Tidak ada data mutasi untuk periode ini.</td></tr>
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
                            </table>
                        </div>
                    </Panel>
                </div>
            )}

            {!loading && mainTab === 'ledger' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.3s ease-out' }}>
                    <Panel>
                        <div style={{ padding: '16px 22px', display: 'flex', gap: '14px', alignItems: 'end', flexWrap: 'wrap' }}>
                            <div style={{ flex: 1, minWidth: '200px' }}>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>Filter Material</label>
                                <select value={materialLedger} onChange={e => setMaterialLedger(e.target.value)} style={inputStyle}>
                                    <option value="">Semua Material</option>
                                    {dataMutasi?.laporan?.map(r => <option key={r.id} value={r.nama}>{r.nama}</option>) || 
                                     Array.from(new Set(ledger.map(l => l.nama_bahan))).map(m => <option key={m} value={m}>{m}</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>Dari Tanggal</label>
                                <input type="date" value={startDateLedger} onChange={e => setStartDateLedger(e.target.value)} style={{...inputStyle, width: 'auto'}} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: '6px' }}>Sampai Tanggal</label>
                                <input type="date" value={endDateLedger} onChange={e => setEndDateLedger(e.target.value)} style={{...inputStyle, width: 'auto'}} />
                            </div>
                            <button onClick={fetchData} style={{ background: 'linear-gradient(135deg,#f59e0b,#d97706)', color: '#0f172a', border: 'none', borderRadius: '10px', padding: '10px 18px', fontWeight: 800, cursor: 'pointer', height: '39px', boxShadow: '0 4px 12px rgba(245,158,11,0.2)' }}>Terapkan</button>
                        </div>
                    </Panel>

                    <Panel>
                        <PanelHeader icon={FileText} title="Rincian Transaksi Keluar/Masuk (Buku Besar)" color="#10b981">
                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>{ledger.length} riwayat transaksi</span>
                        </PanelHeader>
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                                <thead>
                                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                        {['Waktu Transaksi', 'Material', 'Mutasi', 'Jumlah', 'Referensi', 'Dicatat Oleh'].map(h => (
                                            <th key={h} style={{ padding: '12px 16px', textAlign: h === 'Jumlah' ? 'right' : 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {ledger.map(trx => (
                                        <tr key={trx.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                            onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{new Date(trx.dibuat_pada).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'})}</div>
                                                <div style={{ fontSize: '10px', color: '#94a3b8' }}>{new Date(trx.dibuat_pada).toLocaleTimeString('id-ID')}</div>
                                            </td>
                                            <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: 800, color: '#0f172a' }}>{trx.nama_bahan}</td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <span style={{ fontSize: '10px', fontWeight: 800, borderRadius: '4px', padding: '3px 8px', background: trx.jenis_mutasi === 'masuk' ? '#dcfce7' : '#fee2e2', color: trx.jenis_mutasi === 'masuk' ? '#166534' : '#991b1b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                    {trx.jenis_mutasi}
                                                </span>
                                            </td>
                                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                                                <span style={{ fontSize: '15px', fontWeight: 900, color: trx.jenis_mutasi === 'masuk' ? '#10b981' : '#ef4444' }}>
                                                    {trx.jenis_mutasi === 'masuk' ? '+' : '−'}{fmt(trx.jumlah)}
                                                </span>
                                                <span style={{ fontSize: '10px', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>{trx.satuan}</span>
                                            </td>
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569', textTransform: 'capitalize' }}>{trx.referensi_tipe.replace('_', ' ')}</div>
                                                <div style={{ fontSize: '10px', color: '#94a3b8' }}>ID: {trx.referensi_id}</div>
                                            </td>
                                            <td style={{ padding: '14px 16px', fontSize: '12px', color: '#64748b', fontWeight: 600 }}>{trx.dicatat_oleh}</td>
                                        </tr>
                                    ))}
                                    {ledger.length === 0 && (
                                        <tr><td colSpan="6" style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>Tidak ada rincian transaksi mutasi pada periode ini.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Panel>
                </div>
            )}

            {!loading && mainTab === 'pengadaan' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeUp 0.3s ease-out' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px' }}>
                        <StatCard label="Total Biaya Pengadaan" value={formatRupiah(totalExpenditure)} color="#f59e0b" icon={DollarSign} sub="Filter aktif saat ini" />
                        <StatCard label="Jumlah Transaksi" value={filteredRequests.length} color="#3b82f6" icon={Boxes} sub="Filter aktif saat ini" />
                    </div>

                    <Panel>
                        <div style={{ padding: '18px 22px', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '14px', alignItems: 'end' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>Cari Material / Supplier</label>
                                <div style={{ position: 'relative' }}>
                                    <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                                    <input type="text" placeholder="Ketik kata kunci..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ ...inputStyle, paddingLeft: '36px' }} />
                                </div>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>Dari Tanggal</label>
                                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={inputStyle} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>Sampai Tanggal</label>
                                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={inputStyle} />
                            </div>
                        </div>
                    </Panel>

                    <Panel>
                        <PanelHeader icon={Boxes} title="Laporan & Riwayat Pembelian" iconColor="#f59e0b" badge={`${filteredRequests.length} Transaksi`} />
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '800px' }}>
                                <thead>
                                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                        {['Material & Supplier', 'Volume Pembelian', 'Biaya Satuan', 'Total Dana Keluar', 'Status'].map(h => (
                                            <th key={h} style={{ padding: '12px 16px', textAlign: h === 'Total Dana Keluar' ? 'right' : h === 'Volume Pembelian' || h === 'Biaya Satuan' || h === 'Status' ? 'center' : 'left', fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredRequests.map(req => (
                                        <tr key={req.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s' }}
                                            onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                            <td style={{ padding: '14px 16px' }}>
                                                <div style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', marginBottom: '3px' }}>{req.item_name}</div>
                                                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: '5px' }}>Supplier: {req.vendor_name || 'Vendor Umum'}</span>
                                                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>{formatTanggal(req.created_at)}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                                                <div style={{ fontSize: '15px', fontWeight: 900, color: '#0f172a' }}>{req.quantity}</div>
                                                <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase' }}>{req.unit || 'Unit'}</div>
                                            </td>
                                            <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                                                <div style={{ fontSize: '12px', fontWeight: 700, color: '#475569' }}>{req.total_cost > 0 ? formatRupiah(req.total_cost / req.quantity) : '—'}</div>
                                                <div style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase' }}>Per {req.unit || 'QTY'}</div>
                                            </td>
                                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                                                <div style={{ fontSize: '14px', fontWeight: 900, color: '#0f172a' }}>{formatRupiah(req.total_cost)}</div>
                                                <div style={{ fontSize: '10px', color: '#3b82f6', fontWeight: 700, textTransform: 'uppercase' }}>Dana Keluar</div>
                                            </td>
                                            <td style={{ padding: '14px 16px', textAlign: 'center' }}><StatusBadge status={req.status} /></td>
                                        </tr>
                                    ))}
                                    {filteredRequests.length === 0 && (
                                        <tr><td colSpan="5" style={{ padding: '48px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 600 }}>Tidak ada data pembelian.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Panel>
                </div>
            )}
        </div>
    );
}
