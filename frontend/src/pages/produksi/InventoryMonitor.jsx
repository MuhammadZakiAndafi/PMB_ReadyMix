import React, { useEffect, useState } from 'react';
import api from '../../utils/api';
import {
    PackageSearch, AlertTriangle, Activity, DownloadCloud,
    ShieldCheck, Database, Plus, RefreshCw, Truck, CheckCircle2,
    Clock, PackageOpen, Edit3
} from 'lucide-react';
import Swal from 'sweetalert2';
import { exportToExcel } from '../../utils/exportExcel';

const css = `@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}} @keyframes spin{to{transform:rotate(360deg)}}`;

function Panel({ children, style = {} }) {
    return (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '18px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', transition: 'all 0.25s', ...style }}
            onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 28px rgba(0,0,0,0.09)'; e.currentTarget.style.borderColor = 'rgba(245,158,11,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#e2e8f0'; }}>
            {children}
        </div>
    );
}

function PanelHeader({ icon: Icon, title, iconColor = '#f59e0b', badge, children }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #f1f5f9', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '9px', background: `${iconColor}14`, border: `1px solid ${iconColor}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={15} color={iconColor} />
                </div>
                <span style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>{title}</span>
                {badge != null && badge > 0 && (
                    <span style={{ fontSize: '11px', fontWeight: 700, background: iconColor, color: iconColor === '#f59e0b' ? '#0f172a' : '#fff', borderRadius: '100px', padding: '2px 9px' }}>{badge}</span>
                )}
            </div>
            {children}
        </div>
    );
}

export default function InventoryMonitor() {
    const [inventory, setInventory] = useState([]);
    const [prs,       setPrs]       = useState([]); // purchase requests
    const [loading,   setLoading]   = useState(true);

    useEffect(() => { fetchAll(); }, []);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [resInv, resPR] = await Promise.all([
                api.get('/inventory'),
                api.get('/purchase-requests'),
            ]);
            setInventory(resInv.data);
            setPrs(resPR.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    };

    const handleExport = () => {
        const columns = [
            { header: 'Material',   key: 'item_name' },
            { header: 'Stok',       key: 'quantity' },
            { header: 'Satuan',     key: 'unit' },
            { header: 'Minimum',    key: 'min_stock_level' },
            { header: 'Status',     key: 'quantity', formatter: (v, r) => Number(v) <= Number(r.min_stock_level) ? 'KRITIS' : 'AMAN' },
        ];
        exportToExcel(inventory, columns, 'Laporan_Stok_Gudang', 'Stok Gudang');
    };

    const handleOpname = async () => {
        if (!inventory || inventory.length === 0) return Swal.fire('Error', 'Data bahan baku belum termuat.', 'error');
        
        const options = {};
        inventory.forEach(r => options[r.item_name] = `${r.item_name} (Stok: ${r.quantity} ${r.unit})`);

        const { value: selectedBahan } = await Swal.fire({
            title: 'Penyesuaian Stok (Opname)',
            input: 'select',
            inputOptions: options,
            inputPlaceholder: 'Pilih Bahan Baku',
            showCancelButton: true,
            confirmButtonColor: '#f59e0b',
        });

        if (!selectedBahan) return;

        const currentStok = inventory.find(r => r.item_name === selectedBahan)?.quantity || 0;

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
            fetchAll();
        } catch (error) {
            Swal.fire('Gagal', error.response?.data?.message || 'Terjadi kesalahan sistem.', 'error');
        }
    };

    // ── Ajukan Restock ────────────────────────────────────────────────────────
    const handleRequestRestock = async (item) => {
        // Cek apakah sudah ada PR aktif
        const activePR = prs.find(r => r.item_name === item.item_name && ['pending','approved'].includes(r.status));
        if (activePR) {
            Swal.fire({
                icon: 'info',
                title: 'Pengajuan Aktif',
                html: `<p style="font-size:13px;color:#64748b">Sudah ada pengajuan aktif untuk <strong>${item.item_name}</strong> dengan status <strong>${activePR.status === 'pending' ? 'Menunggu Keuangan' : 'Disetujui — Menunggu Barang'}</strong>.<br><br>Tunggu hingga pengajuan selesai sebelum mengajukan lagi.</p>`,
                confirmButtonColor: '#f59e0b',
            });
            return;
        }

        const { value: qty } = await Swal.fire({
            title: `Ajukan Restock: ${item.item_name}`,
            html: `
                <div style="text-align:left">
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 14px;margin-bottom:16px;font-size:12px;color:#64748b">
                        Stok saat ini: <strong style="color:#0f172a">${Number(item.quantity).toLocaleString('id-ID')} ${item.unit}</strong>
                        &nbsp;|&nbsp; Batas minimum: <strong style="color:#ef4444">${Number(item.min_stock_level).toLocaleString('id-ID')} ${item.unit}</strong>
                    </div>
                    <label style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px">Jumlah yang Dibutuhkan (${item.unit})</label>
                    <input id="swal-qty" class="swal2-input" type="number" min="0.01" step="0.01" placeholder="Masukkan jumlah..." style="margin:8px 0 14px;width:100%">
                    <label style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px">Alasan / Keterangan</label>
                    <textarea id="swal-notes" class="swal2-textarea" placeholder="Contoh: Persiapan produksi 5 pesanan minggu depan" style="margin:8px 0 0;width:100%;height:64px"></textarea>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: '📤 Kirim ke Keuangan',
            cancelButtonText: 'Batal',
            confirmButtonColor: '#f59e0b',
            preConfirm: () => {
                const q = document.getElementById('swal-qty').value;
                if (!q || parseFloat(q) <= 0) {
                    Swal.showValidationMessage('Jumlah harus lebih dari 0');
                    return false;
                }
                return { qty: parseFloat(q), notes: document.getElementById('swal-notes').value };
            },
        });

        if (!qty) return;
        try {
            await api.post('/purchase-requests', {
                item_name: item.item_name,
                quantity:  qty.qty,
                unit:      item.unit,
                notes:     qty.notes,
            });
            Swal.fire({
                icon: 'success',
                title: 'Pengajuan Terkirim!',
                html: `<p style="font-size:13px;color:#64748b">Pengajuan restock <strong>${item.item_name}</strong> diteruskan ke Admin Keuangan untuk persetujuan.</p>`,
                confirmButtonColor: '#f59e0b',
            });
            fetchAll();
        } catch (err) {
            Swal.fire('Gagal', err?.response?.data?.message || 'Terjadi kesalahan saat mengirim pengajuan.', 'error');
        }
    };

    // ── Konfirmasi Penerimaan Barang (HANYA oleh Produksi) ────────────────────
    const handleConfirmReceived = async (pr) => {
        const maxQty = Number(pr.quantity);
        const { value: result } = await Swal.fire({
            title: 'Konfirmasi Kedatangan Barang',
            html: `
                <div style="text-align:left">
                    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:16px">
                        <div style="font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;margin-bottom:4px">Pesanan dari keuangan</div>
                        <div style="font-size:16px;font-weight:900;color:#0f172a">${pr.item_name}</div>
                        <div style="font-size:13px;color:#2563eb;font-weight:700">${maxQty.toLocaleString('id-ID')} ${pr.unit || 'unit'} dari ${pr.vendor_name}</div>
                    </div>
                    <label style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px">
                        Kuantitas Aktual Diterima (${pr.unit || 'unit'}) *
                    </label>
                    <input id="swal-recv" class="swal2-input" type="number" min="0.01" step="0.01"
                        max="${maxQty}"
                        placeholder="Maks: ${maxQty.toLocaleString('id-ID')} ${pr.unit || 'unit'}"
                        style="margin:8px 0 0;width:100%">
                    <p style="font-size:11px;color:#94a3b8;margin:6px 0 0">
                        ⚠ Jika ada kekurangan, masukkan jumlah aktual. Kekurangan akan dicatat otomatis.
                    </p>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: '📦 Sahkan Penerimaan',
            confirmButtonColor: '#10b981',
            cancelButtonText: 'Batal',
            preConfirm: () => {
                const q = parseFloat(document.getElementById('swal-recv').value);
                if (!q || isNaN(q) || q <= 0) {
                    Swal.showValidationMessage('Kuantitas harus lebih dari 0');
                    return false;
                }
                if (q > maxQty) {
                    Swal.showValidationMessage(`Kuantitas tidak boleh melebihi pesanan (${maxQty.toLocaleString('id-ID')} ${pr.unit || 'unit'})`);
                    return false;
                }
                return q;
            },
        });

        if (!result) return;

        // Konfirmasi jika ada kekurangan
        if (result < maxQty) {
            const shortfall = maxQty - result;
            const { isConfirmed } = await Swal.fire({
                icon: 'warning',
                title: 'Barang Tidak Lengkap?',
                html: `<p style="font-size:13px;color:#64748b">
                    Anda menerima <strong>${result.toLocaleString('id-ID')}</strong> dari <strong>${maxQty.toLocaleString('id-ID')} ${pr.unit || 'unit'}</strong>.<br>
                    <strong style="color:#f59e0b">Kekurangan: ${shortfall.toLocaleString('id-ID')} ${pr.unit || 'unit'}</strong><br><br>
                    Kekurangan akan dicatat. Lanjutkan konfirmasi?
                </p>`,
                showCancelButton: true,
                confirmButtonText: 'Ya, Konfirmasi',
                cancelButtonText: 'Ubah Angka',
                confirmButtonColor: '#10b981',
            });
            if (!isConfirmed) return;
        }

        try {
            const res = await api.put(`/purchase-requests/${pr.id}`, {
                status: 'received',
                received_quantity: result,
            });
            Swal.fire({
                icon: 'success',
                title: 'Stok Ditambahkan!',
                html: `<p style="font-size:13px;color:#64748b">
                    <strong>${result.toLocaleString('id-ID')} ${pr.unit || 'unit'} ${pr.item_name}</strong> berhasil masuk ke gudang.
                    ${result < maxQty ? `<br><span style="color:#f59e0b">Catatan kekurangan telah direkam.</span>` : ''}
                </p>`,
                confirmButtonColor: '#10b981',
            });
            fetchAll();
        } catch (err) {
            Swal.fire('Gagal', err?.response?.data?.message || 'Gagal memproses penerimaan.', 'error');
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '12px' }}>
            <style>{css}</style>
            <div style={{ width: '30px', height: '30px', borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#94a3b8' }}>Sinkronisasi stok gudang...</span>
        </div>
    );

    const criticalItems = inventory.filter(i => Number(i.quantity) <= Number(i.min_stock_level));
    const approvedPRs   = prs.filter(r => r.status === 'approved');
    const pendingPRs    = prs.filter(r => r.status === 'pending');

    // Helper: cek apakah material sudah punya PR aktif
    const getActivePR = (itemName) => prs.find(r => r.item_name === itemName && ['pending', 'approved'].includes(r.status));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', animation: 'fadeUp 0.4s ease-out', paddingBottom: '24px' }}>
            <style>{css}</style>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', marginBottom: '4px' }}>Manajemen Stok Gudang</h1>
                    <p style={{ fontSize: '13px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Activity size={12} color="#10b981" /> Monitor stok · Ajukan restock · Konfirmasi barang masuk
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={fetchAll} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#64748b', transition: 'all 0.2s' }}>
                        <RefreshCw size={13} /> Refresh
                    </button>
                    <button onClick={handleOpname} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '9px 16px', cursor: 'pointer', fontSize: '12px', fontWeight: 700, color: '#0f172a', transition: 'all 0.2s' }}>
                        <Edit3 size={13} /> Penyesuaian Stok (Opname)
                    </button>
                    <button onClick={handleExport} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg,#f59e0b,#d97706)', border: 'none', borderRadius: '10px', padding: '9px 18px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#0f172a', boxShadow: '0 4px 12px rgba(245,158,11,0.25)', transition: 'all 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                        <DownloadCloud size={13} /> Unduh Laporan
                    </button>
                </div>
            </div>

            {/* Metric Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px' }}>
                {[
                    { label: 'Total Material', value: inventory.length, color: '#0f172a', bg: '#f8fafc', border: '#e2e8f0' },
                    { label: 'Stok Kritis',    value: criticalItems.length, color: '#ef4444', bg: '#fef2f2', border: '#fca5a5' },
                    { label: 'PR Menunggu',    value: pendingPRs.length,   color: '#d97706', bg: '#fffbeb', border: '#fcd34d' },
                    { label: 'Menunggu Barang',value: approvedPRs.length,  color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
                ].map(m => (
                    <div key={m.label} style={{ background: m.bg, border: `1px solid ${m.border}`, borderRadius: '14px', padding: '16px 18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ fontSize: '32px', fontWeight: 900, color: m.color, lineHeight: 1 }}>{m.value}</div>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748b' }}>{m.label}</div>
                    </div>
                ))}
            </div>

            {/* Alert kritis */}
            {criticalItems.length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderLeft: '4px solid #ef4444', borderRadius: '14px', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <AlertTriangle size={18} color="#ef4444" />
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: 800, color: '#991b1b' }}>⚠️ {criticalItems.length} Material Stok Kritis!</div>
                        <div style={{ fontSize: '12px', color: '#b91c1c' }}>{criticalItems.map(i => i.item_name).join(' · ')} — Segera ajukan restock.</div>
                    </div>
                </div>
            )}

            {/* ══ BAGIAN 1: Barang Menunggu Konfirmasi (PR Approved) ══ */}
            {approvedPRs.length > 0 && (
                <Panel>
                    <PanelHeader icon={Truck} title="Barang Dalam Perjalanan — Butuh Konfirmasi Anda" iconColor="#3b82f6" badge={approvedPRs.length}>
                        <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Konfirmasi setelah barang tiba secara fisik</span>
                    </PanelHeader>
                    <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                        {approvedPRs.map(pr => (
                            <div key={pr.id} style={{ border: '1px solid #bfdbfe', background: '#eff6ff', borderRadius: '14px', padding: '16px', transition: 'all 0.2s' }}
                                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 16px rgba(59,130,246,0.12)'; }}
                                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                    <span style={{ fontSize: '9px', fontWeight: 800, background: '#3b82f6', color: '#fff', borderRadius: '100px', padding: '2px 9px' }}>DANA DICAIRKAN</span>
                                    <span style={{ fontSize: '10px', color: '#94a3b8' }}>{new Date(pr.created_at).toLocaleDateString('id-ID')}</span>
                                </div>
                                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a', marginBottom: '2px' }}>{pr.item_name}</div>
                                <div style={{ fontSize: '22px', fontWeight: 900, color: '#2563eb', marginBottom: '10px' }}>
                                    {Number(pr.quantity).toLocaleString('id-ID')} <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>{pr.unit}</span>
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.8)', border: '1px solid #bfdbfe', borderRadius: '9px', padding: '9px 12px', marginBottom: '12px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Supplier</span>
                                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#0f172a' }}>{pr.vendor_name}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>Biaya</span>
                                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#0f172a' }}>Rp {Number(pr.total_cost || 0).toLocaleString('id-ID')}</span>
                                    </div>
                                </div>
                                <button onClick={() => handleConfirmReceived(pr)}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px', background: 'linear-gradient(135deg,#10b981,#059669)', border: 'none', borderRadius: '10px', padding: '11px', cursor: 'pointer', fontSize: '12px', fontWeight: 800, color: '#fff', boxShadow: '0 4px 12px rgba(16,185,129,0.2)', transition: 'all 0.2s' }}
                                    onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-1px)'}
                                    onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
                                    <PackageOpen size={14} /> Konfirmasi Barang Tiba
                                </button>
                            </div>
                        ))}
                    </div>
                </Panel>
            )}

            {/* ══ BAGIAN 2: Grid Stok Material ══ */}
            <Panel>
                <PanelHeader icon={Database} title="Status Stok Real-Time" iconColor="#10b981">
                    <button onClick={fetchAll} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 11px', cursor: 'pointer', fontSize: '11px', fontWeight: 700, color: '#64748b' }}>
                        <RefreshCw size={11} /> Sync
                    </button>
                </PanelHeader>
                <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                    {inventory.map(item => {
                        const current   = Number(item.quantity);
                        const min       = Number(item.min_stock_level);
                        const isCrit    = current <= min;
                        const isWarning = current <= min * 1.5 && !isCrit;
                        const pct       = Math.min(100, (current / Math.max(min * 5, 1)) * 100);
                        const barColor  = isCrit ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';
                        const activePR  = getActivePR(item.item_name);

                        return (
                            <div key={item.id} style={{ background: isCrit ? '#fef2f2' : '#fafafa', border: `1px solid ${isCrit ? '#fca5a5' : '#e2e8f0'}`, borderRadius: '14px', padding: '16px', borderLeft: isCrit ? '3px solid #ef4444' : isWarning ? '3px solid #f59e0b' : '3px solid #10b981' }}>
                                {/* Header */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                    <span style={{ fontSize: '12px', fontWeight: 800, color: isCrit ? '#991b1b' : '#0f172a' }}>{item.item_name}</span>
                                    {isCrit ? <AlertTriangle size={14} color="#ef4444" /> : <ShieldCheck size={14} color="#10b981" />}
                                </div>

                                {/* Quantity */}
                                <div style={{ marginBottom: '6px' }}>
                                    <span style={{ fontSize: '28px', fontWeight: 900, color: isCrit ? '#ef4444' : '#0f172a', lineHeight: 1 }}>{current.toLocaleString('id-ID')}</span>
                                    <span style={{ fontSize: '11px', fontWeight: 600, color: '#94a3b8', marginLeft: '4px' }}>{item.unit}</span>
                                </div>

                                {/* Status badge */}
                                <span style={{ display: 'inline-block', fontSize: '9px', fontWeight: 800, borderRadius: '100px', padding: '2px 8px', marginBottom: '10px', background: isCrit ? '#fef2f2' : isWarning ? '#fffbeb' : '#f0fdf4', border: `1px solid ${isCrit ? '#fca5a5' : isWarning ? '#fcd34d' : '#86efac'}`, color: isCrit ? '#dc2626' : isWarning ? '#d97706' : '#16a34a' }}>
                                    {isCrit ? '⚠ KRITIS' : isWarning ? '⚡ PERHATIAN' : '✓ AMAN'}
                                </span>

                                {/* Progress bar */}
                                <div style={{ fontSize: '10px', fontWeight: 700, color: '#94a3b8', marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>Min: {min.toLocaleString('id-ID')}</span>
                                    <span>{Math.round(pct)}%</span>
                                </div>
                                <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', overflow: 'hidden', marginBottom: '12px' }}>
                                    <div style={{ height: '100%', borderRadius: '3px', background: barColor, width: `${pct}%`, transition: 'width 1s ease' }} />
                                </div>

                                {/* Tombol / PR Badge */}
                                {activePR ? (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: activePR.status === 'pending' ? '#fffbeb' : '#eff6ff', border: `1px solid ${activePR.status === 'pending' ? '#fcd34d' : '#bfdbfe'}`, borderRadius: '9px', padding: '8px 10px' }}>
                                        {activePR.status === 'pending'
                                            ? <Clock size={12} color="#d97706" />
                                            : <Truck size={12} color="#2563eb" />
                                        }
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: activePR.status === 'pending' ? '#92400e' : '#1e40af' }}>
                                            {activePR.status === 'pending' ? 'PR menunggu keuangan' : `Barang dipesan: ${Number(activePR.quantity).toLocaleString('id-ID')} ${activePR.unit}`}
                                        </span>
                                    </div>
                                ) : (
                                    <button onClick={() => handleRequestRestock(item)}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', background: isCrit ? '#fef2f2' : '#f8fafc', border: `1px solid ${isCrit ? '#fca5a5' : '#e2e8f0'}`, borderRadius: '9px', padding: '9px', cursor: 'pointer', fontSize: '11px', fontWeight: 800, color: isCrit ? '#dc2626' : '#475569', transition: 'all 0.2s' }}
                                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#f59e0b'; e.currentTarget.style.color = '#d97706'; e.currentTarget.style.background = '#fffbeb'; }}
                                        onMouseLeave={e => { e.currentTarget.style.borderColor = isCrit ? '#fca5a5' : '#e2e8f0'; e.currentTarget.style.color = isCrit ? '#dc2626' : '#475569'; e.currentTarget.style.background = isCrit ? '#fef2f2' : '#f8fafc'; }}>
                                        <Plus size={12} /> Ajukan Restock
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </Panel>

            {/* Info box */}
            <Panel>
                <div style={{ padding: '20px 24px', display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '11px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Database size={18} color="#f59e0b" />
                    </div>
                    <div>
                        <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>Alur Manajemen Stok</h4>
                        <p style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.7 }}>
                            <strong>Produksi</strong> ajukan restock → <strong>Keuangan</strong> setujui & catat harga/supplier → <strong>Produksi</strong> konfirmasi kedatangan fisik (qty aktual ≤ qty pesanan) → Stok otomatis bertambah. Potong stok terjadi otomatis saat mulai produksi pesanan.
                        </p>
                    </div>
                </div>
            </Panel>
        </div>
    );
}
