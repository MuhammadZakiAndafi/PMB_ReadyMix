import api, { getFileUrl } from './api';
import Swal from 'sweetalert2';

/**
 * handleViewDocument — Tampilkan arsip dokumen per pesanan.
 * Menggunakan field name dari schema 3NF final:
 *   pembayaran: file_bukti, file_invoice, nomor_invoice, jenis, status
 *   pengiriman: file_surat_jalan, nomor_surat_jalan, foto_uji_slump, hasil_uji_slump
 *   produksi:   file_uji_lab, hasil_uji_lab
 */
export const handleViewDocument = async (orderId, user) => {
    try {
        Swal.fire({ title: 'Memuat berkas...', didOpen: () => Swal.showLoading() });

        const userRole = user?.peran || user?.role;
        const isPublic = !user || !userRole || userRole === 'customer';

        // ── Fetch data pesanan ────────────────────────────────────────────────
        let orderData = {};
        let produksiData = null;

        if (isPublic) {
            // Publik: endpoint tanpa auth
            const res = await api.get(`/pesanan/publik/${orderId}`)
                .catch(() => api.get(`/orders/public/${orderId}`));
            orderData = res.data;
        } else {
            // Staff: endpoint dengan JWT token
            const res = await api.get(`/pesanan/${orderId}`)
                .catch(() => api.get(`/orders/${orderId}`));
            orderData = res.data;

            // Ambil data produksi (untuk file_uji_lab)
            try {
                const prodRes = await api.get(`/produksi/${orderId}`);
                produksiData = prodRes.data;
            } catch (_) { /* produksi mungkin belum ada */ }
        }

        // ── Normalisasi nama field dari API response ───────────────────────────
        // API /pesanan/:id mengembalikan: pembayaran[], pengiriman{}
        const pembayaranList = orderData.pembayaran || orderData.payments || [];
        const pengirimanData = orderData.pengiriman || orderData.delivery || null;

        let docs = [];

        // ── 1. Invoice (dari tabel invoice yang di-join ke pesanan) ──────────
        if (orderData.file_invoice_pdf) {
            docs.push({
                type: 'invoice',
                label: `📄 Invoice ${orderData.nomor_invoice || `#${orderId}`}`,
                url: orderData.file_invoice_pdf,
                date: orderData.dibuat_pada,
                verified: true,
            });
        }

        // ── 2. Bukti Pembayaran (file_bukti dalam tabel pembayaran) ──────────
        pembayaranList.forEach(p => {
            if (p.file_bukti) {
                const label = p.jenis === 'dp' ? 'DP' : p.jenis === 'pelunasan' ? 'Pelunasan' : 'Tunai';
                const statusLabel = p.status === 'disetujui' ? '✓ Terverifikasi' : p.status === 'ditolak' ? '✗ Ditolak' : '⏳ Menunggu';
                docs.push({
                    type: 'payment',
                    label: `💳 Bukti Bayar ${label} (${statusLabel})`,
                    url: p.file_bukti,
                    date: p.dibuat_pada,
                    verified: p.status === 'disetujui',
                });
            }
        });

        // ── 3. Surat Jalan (file_surat_jalan dalam tabel pengiriman) ─────────
        if (pengirimanData?.file_surat_jalan) {
            docs.push({
                type: 'surat_jalan',
                label: `🚛 Surat Jalan (${pengirimanData.nomor_surat_jalan || '—'})`,
                url: pengirimanData.file_surat_jalan,
                date: pengirimanData.dibuat_pada,
            });
        }

        // ── 4. Hasil Uji Lab (file_uji_lab dalam tabel produksi) ─────────────
        const labFile = produksiData?.file_uji_lab || orderData.file_uji_lab;
        if (labFile) {
            docs.push({
                type: 'lab_test',
                label: `🧪 Hasil Uji Lab${produksiData?.hasil_uji_lab ? ` — ${produksiData.hasil_uji_lab}` : ''}`,
                url: labFile,
                date: produksiData?.uji_lab_pada || orderData.uji_lab_pada,
            });
        }

        // ── 5. Foto Uji Slump (foto_uji_slump dalam tabel pengiriman) ────────
        if (pengirimanData?.foto_uji_slump) {
            docs.push({
                type: 'slump_test',
                label: `💧 Foto Uji Slump${pengirimanData.hasil_uji_slump ? ` — ${pengirimanData.hasil_uji_slump} cm` : ''}`,
                url: pengirimanData.foto_uji_slump,
                date: pengirimanData.uji_slump_pada,
            });
        }

        // ── Filter berdasarkan role ───────────────────────────────────────────
        const rolePermissions = {
            'admin_sales':    ['invoice', 'payment', 'surat_jalan'],
            'admin_keuangan': ['invoice', 'payment', 'surat_jalan', 'lab_test', 'slump_test'],
            'tim_produksi':   ['surat_jalan', 'lab_test', 'slump_test'],
            'produksi':       ['surat_jalan', 'lab_test', 'slump_test'],
            'tim_lapangan':   ['surat_jalan', 'slump_test'],
            'lapangan':       ['surat_jalan', 'slump_test'],
            'super_admin':    ['invoice', 'payment', 'surat_jalan', 'lab_test', 'slump_test'],
            'owner':          ['invoice', 'payment', 'surat_jalan', 'lab_test', 'slump_test'],
        };

        const allowedTypes = isPublic
            ? ['invoice', 'payment', 'surat_jalan']
            : (rolePermissions[userRole] || ['invoice', 'payment', 'surat_jalan', 'lab_test', 'slump_test']);

        const filteredDocs = docs.filter(d => allowedTypes.includes(d.type));

        if (filteredDocs.length === 0) {
            Swal.fire({
                icon: 'info',
                title: 'Belum Ada Berkas',
                html: `<p style="color:#64748b;font-size:13px;">Belum ada dokumen yang tersedia untuk pesanan <b>${orderId}</b>.</p>
                       <p style="color:#94a3b8;font-size:11px;margin-top:8px;">Dokumen muncul setelah pembayaran diverifikasi, produksi dimulai, atau surat jalan diterbitkan.</p>`,
            });
            return;
        }

        const docListHtml = filteredDocs.map(doc => {
            const url = getFileUrl(doc.url);
            const dateStr = doc.date ? new Date(doc.date).toLocaleString('id-ID') : '—';
            const verifiedBadge = doc.verified === true ? `<span style="font-size:9px;background:#f0fdf4;border:1px solid #86efac;color:#16a34a;border-radius:100px;padding:1px 7px;margin-left:6px;">✓ Terverifikasi</span>` : '';
            return `
                <a href="${url}" target="_blank" rel="noreferrer"
                    style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border:2px solid #e5e7eb;border-radius:12px;margin-bottom:8px;text-decoration:none;color:#111;font-weight:700;transition:all 0.15s;"
                    onmouseover="this.style.borderColor='#f59e0b';this.style.background='#fffbeb'"
                    onmouseout="this.style.borderColor='#e5e7eb';this.style.background='white'">
                    <div style="display:flex;flex-direction:column;align-items:start;gap:2px;">
                        <span style="font-size:13px;">${doc.label}${verifiedBadge}</span>
                        <span style="font-size:10px;color:#9ca3af;font-weight:400;">${dateStr}</span>
                    </div>
                    <span style="font-size:10px;background:#f3f4f6;padding:4px 10px;border-radius:6px;color:#6b7280;white-space:nowrap;margin-left:10px;">↗ Buka</span>
                </a>`;
        }).join('');

        Swal.fire({
            title: `<span style="font-size:16px;font-weight:900;">Arsip Dokumen</span><br><span style="font-size:11px;color:#94a3b8;font-weight:500;">${orderId}</span>`,
            html: `<div style="text-align:left;max-height:380px;overflow-y:auto;padding:4px;">${docListHtml}</div>`,
            width: 520,
            showConfirmButton: false,
            showCloseButton: true,
            padding: '1.5em'
        });

    } catch (error) {
        console.error('handleViewDocument error details:', {
            message: error.message,
            status: error?.response?.status,
            data: error?.response?.data,
            orderId
        });
        
        let msg = 'Gagal memuat berkas dokumen.';
        if (error?.response?.status === 401) msg = 'Sesi login tidak valid. Silakan login ulang.';
        else if (error?.response?.status === 403) msg = 'Anda tidak memiliki izin untuk melihat dokumen pesanan ini.';
        else if (error?.response?.status === 404) msg = 'Data pesanan atau dokumen tidak ditemukan di server.';
        else if (error.message.includes('Network Error')) msg = 'Koneksi ke server terputus. Periksa jaringan Anda.';

        Swal.fire({
            icon: 'error',
            title: 'Gagal Membuka Dokumen',
            text: msg,
            footer: `<span style="font-size:10px;color:#94a3b8">Error: ${error.message}</span>`
        });
    }
};
