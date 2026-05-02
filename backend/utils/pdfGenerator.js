const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// ===== INFO PERUSAHAAN =====
const COMPANY = {
    name: 'PT PANCA MULIA BETON',
    tagline: 'Penyedia Ready Mix Profesional & Berkualitas',
    address: 'Jl. By Pass, Pulai Anak Air, Kec. Mandiangin Koto Selayan',
    city: 'Kota Bukittinggi, Sumatera Barat 26138',
    phone: '0822-8318-9071',
    email: 'pancamuliabeton@gmail.com',
    banks: [
        { name: 'BCA', account: '123-456-7890', holder: 'PT Panca Mulia Beton' },
        { name: 'Mandiri', account: '098-765-4321', holder: 'PT Panca Mulia Beton' }
    ]
};

function drawHeader(doc, title, idLabel, idValue) {
    const logoPath = path.join(__dirname, '../../frontend/public/images/logo.png');
    let startX = 50;

    if (fs.existsSync(logoPath)) {
        doc.image(logoPath, 50, 45, { width: 45 });
        startX = 105;
    }

    // Company Name & Info
    doc.fillColor('#f59e0b').fontSize(18).font('Helvetica-Bold').text(COMPANY.name, startX, 47);
    doc.fillColor('#4b5563').fontSize(8).font('Helvetica')
        .text(COMPANY.address, startX, 64)
        .text(COMPANY.city, startX, 76)
        .text(`Telp: ${COMPANY.phone}   |   Email: ${COMPANY.email}`, startX, 88);

    // Document Title
    doc.fillColor('#111827').fontSize(24).font('Helvetica-Bold')
        .text(title, 0, 45, { align: 'right', width: 545 });

    const today = new Date();
    const dateStr = `${today.getDate().toString().padStart(2, '0')}/${(today.getMonth() + 1).toString().padStart(2, '0')}/${today.getFullYear()}`;

    // Metadata Right
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#6b7280');
    doc.text(`${idLabel}:`, 360, 78, { align: 'right', width: 80 });
    doc.text(`Tanggal Cetak:`, 360, 92, { align: 'right', width: 80 });
    
    doc.font('Helvetica').fillColor('#111827');
    doc.text(idValue, 450, 78);
    doc.text(dateStr, 450, 92);

    doc.moveTo(50, 115).lineTo(545, 115).lineWidth(2).strokeColor('#f59e0b').stroke();
}

/**
 * Generate Invoice PDF
 */
function generateInvoicePDF(invoiceData) {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 50 });
            const filename = `invoice_${invoiceData.invoiceId}_${Date.now()}.pdf`;
            const uploadDir = path.join(__dirname, '../uploads');

            if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

            const filepath = path.join(uploadDir, filename);
            const stream = fs.createWriteStream(filepath);
            doc.pipe(stream);

            // Extract Data Safely
            const invoiceIdStr = invoiceData.invoiceNumber || invoiceData.invoiceId || 'UNKNOWN';
            const orderObj     = invoiceData.pesanan || invoiceData.order || invoiceData;
            const pmnt         = invoiceData.pembayaran || invoiceData.payment || {};
            const invType      = invoiceData.jenis || invoiceData.invoiceType || invoiceData.type || '';
            const custName     = orderObj.nama_pelanggan || orderObj.customerName || orderObj.customer_name || 'Pelanggan';
            const projName     = orderObj.nama_proyek || orderObj.projectName || orderObj.project_name || '-';
            const projLoc      = orderObj.nama_lokasi || orderObj.projectLocation || orderObj.project_location || '-';
            const orderIdStr   = orderObj.id || orderObj.orderId || '-';
            
            const totalP       = (parseFloat(orderObj.harga_snapshot_per_m3||0) * parseFloat(orderObj.volume_m3||0)) + (orderObj.perlu_pompa ? 500000 : 0);
            const rawDp        = parseFloat(orderObj.dp_jumlah || 0);
            const dpPct        = totalP > 0 ? (rawDp / totalP * 100).toFixed(0) : 30;
            
            const amnt         = parseFloat(invoiceData.jumlah || invoiceData.amount || 0);
            const vol          = parseFloat(orderObj.volume_m3 || orderObj.volume || 0);
            const concQ        = orderObj.kode_mutu || orderObj.concreteQuality || orderObj.concrete_quality || '-';

            // Draw Header
            drawHeader(doc, 'INVOICE', 'No. Invoice', invoiceIdStr);

            // ================== CUSTOMER INFO ==================
            doc.fontSize(10).font('Helvetica-Bold').fillColor('#9ca3af').text('DITAGIHKAN KEPADA:', 50, 135);
            doc.fontSize(12).font('Helvetica-Bold').fillColor('#111827').text(custName.toUpperCase(), 50, 150);
            doc.fontSize(9).font('Helvetica')
                .text(`Proyek: ${projName}`, 50, 166)
                .text(`Lokasi: ${projLoc}`, 50, 178);

            doc.fontSize(10).font('Helvetica-Bold').fillColor('#9ca3af').text('REFERENSI ORDER:', 350, 135);
            doc.fontSize(11).font('Helvetica-Bold').fillColor('#111827').text(orderIdStr, 350, 150);

            // ================== INVOICE TYPE BADGE ==================
            const sisaPct = Math.max(100 - dpPct, 0);
            let typeLabel = 'PEMBAYARAN CASH (LUNAS)';
            let typeColor = '#10b981'; // green
            let bgColor   = '#ecfdf5';

            const typeLower = (invType).toLowerCase();
            if (typeLower === 'dp') {
                typeLabel = `UANG MUKA (DP ${dpPct}%)`;
                typeColor = '#f59e0b'; // amber
                bgColor = '#fffbeb';
            } else if (typeLower === 'pelunasan') {
                typeLabel = `PELUNASAN (${sisaPct}%)`;
                typeColor = '#3b82f6'; // blue
                bgColor = '#eff6ff';
            }

            doc.roundedRect(50, 210, 495, 30, 6).fill(bgColor);
            doc.fillColor(typeColor).fontSize(12).font('Helvetica-Bold')
                .text(typeLabel, 0, 219, { align: 'center', width: 595 });

            // ================== ITEMS TABLE ==================
            let y = 265;
            // Table Header Background
            doc.roundedRect(50, y, 495, 25, 4).fill('#1f2937');
            doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
            doc.text('Deskripsi Material', 65, y + 8);
            doc.text('Mutu', 260, y + 8);
            doc.text('Volume', 340, y + 8);
            doc.text('Harga Satuan', 400, y + 8);
            doc.text('Total', 480, y + 8, { width: 55, align: 'right' });

            y += 25;
            doc.fillColor('#374151').font('Helvetica').fontSize(10);
            
            // Item Row (Dummy logic for price calculation)
            const pricePerCube = vol > 0 ? (totalP / vol) : 0;
            
            doc.text('Beton Cor Ready Mix', 65, y + 10);
            doc.text(concQ, 260, y + 10);
            doc.text(`${vol} m³`, 340, y + 10);
            doc.text(pricePerCube > 0 ? pricePerCube.toLocaleString('id-ID') : 'Estimasi', 400, y + 10);
            doc.font('Helvetica-Bold').text(totalP.toLocaleString('id-ID'), 480, y + 10, { width: 55, align: 'right' });

            y += 35;
            doc.moveTo(50, y).lineTo(545, y).lineWidth(1).strokeColor('#e5e7eb').stroke();

            // ========================== TOTALS ==========================
            y += 15;
            doc.font('Helvetica-Bold').fillColor('#111827').fontSize(10);
            doc.text('Grand Total Pesanan :', 330, y);
            doc.text(`Rp ${totalP.toLocaleString('id-ID')}`, 430, y, { width: 105, align: 'right' });
            
            y += 25;
            doc.roundedRect(260, y, 285, 35, 6).fill(bgColor);
            doc.fillColor(typeColor).fontSize(12);
            doc.text(`NILAI DITAGIHKAN :`, 275, y + 12);
            doc.fontSize(14).text(`Rp ${amnt.toLocaleString('id-ID')}`, 400, y + 10, { width: 130, align: 'right' });

            // ================== FOOTER / PAYMENT INFO ==================
            y += 70;
            doc.fillColor('#4b5563').fontSize(9).font('Helvetica-Bold').text('METODE PEMBAYARAN: TRANSFER BANK', 50, y);
            doc.moveTo(50, y+12).lineTo(250, y+12).lineWidth(0.5).strokeColor('#d1d5db').stroke();
            
            y += 20;
            doc.font('Helvetica').text('Silakan lakukan pembayaran ke salah satu rekening berikut:', 50, y);
            
            COMPANY.banks.forEach((bank, i) => {
                doc.font('Helvetica-Bold').fillColor('#111827').text(`Bank ${bank.name}: ${bank.account}`, 50, y + 15 + (i * 22));
                doc.font('Helvetica').fillColor('#6b7280').text(`Atas Nama : ${bank.holder}`, 50, y + 26 + (i * 22));
            });

            // Signatures
            doc.fillColor('#111827');
            doc.text('Hormat Kami,', 450, y + 15, { align: 'center', width: 95 });
            doc.font('Helvetica-Bold').text('Divisi Keuangan Panca Mulia', 400, y + 80, { align: 'center', width: 195 });
            doc.moveTo(430, y + 75).lineTo(565, y + 75).lineWidth(1).strokeColor('#111827').stroke();

            // Yellow bottom stripe
            doc.rect(0, 832, 595, 10).fill('#f59e0b');

            doc.end();
            stream.on('finish', () => resolve(`/uploads/${filename}`));
            stream.on('error', (err) => reject(err));
        } catch (error) {
            reject(error);
        }
    });
}

/**
 * Generate Surat Jalan PDF
 */
function generateSuratJalanPDF(data) {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ size: 'A4', margin: 50 });
            const filename = `surat_jalan_${data.orderId}_${Date.now()}.pdf`;
            const uploadDir = path.join(__dirname, '../uploads');
            
            if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

            const filepath = path.join(uploadDir, filename);
            const stream = fs.createWriteStream(filepath);
            doc.pipe(stream);

            drawHeader(doc, 'SURAT JALAN', 'Referensi Order', data.orderId || '-');

            // ================== CUSTOMER & PROJECT INFO ==================
            doc.fontSize(10).font('Helvetica-Bold').fillColor('#9ca3af').text('TUJUAN PENGIRIMAN:', 50, 135);
            doc.fontSize(12).font('Helvetica-Bold').fillColor('#111827').text((data.namaPelanggan || data.namaCustomer || data.nama_pelanggan || data.customerName || '-').toUpperCase(), 50, 150);
            doc.fontSize(9).font('Helvetica')
                .text(`Proyek: ${data.namaProyek || data.nama_proyek || data.projectName || '-'}`, 50, 166)
                .text(`Lokasi: ${data.alamatProyek || data.nama_lokasi || data.projectLocation || '-'}`, 50, 178);

            doc.fontSize(10).font('Helvetica-Bold').fillColor('#9ca3af').text('KETERANGAN:', 350, 135);
            doc.fontSize(9).font('Helvetica').fillColor('#374151')
                .text(`Penanggung Jawab: ${data.picLapangan || data.nama_pelanggan || data.lapanganName || '-'}`, 350, 150)
                .text(`Telepon Lapangan: ${data.no_hp_pelanggan || '-'}`, 350, 162);

            // ================== MATERIAL INFO ==================
            let y = 205;
            doc.roundedRect(50, y, 495, 25, 4).fill('#1f2937');
            doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold');
            doc.text('Deskripsi Material', 65, y + 8);
            doc.text('Mutu Beton', 260, y + 8);
            doc.text('Banyak/Volume', 400, y + 8);

            y += 25;
            doc.fillColor('#111827').font('Helvetica').fontSize(10);
            doc.text('Beton Cor Ready Mix (Volume Utuh)', 65, y + 10);
            doc.text(data.mutu || data.kode_mutu || data.concreteQuality || '-', 260, y + 10);
            doc.font('Helvetica-Bold').text(data.volume ? `${data.volume} m³` : (data.volume_m3 ? `${data.volume_m3} m³` : '-'), 400, y + 10);

            y += 35;
            doc.moveTo(50, y).lineTo(545, y).lineWidth(1).strokeColor('#e5e7eb').stroke();

            // ================== ARMADA TRUK ==================
            y += 20;
            doc.fillColor('#f59e0b');
            doc.moveTo(50, y).lineTo(545, y).lineWidth(2).stroke();
            doc.moveTo(50, y+25).lineTo(545, y+25).lineWidth(1).strokeColor('#e5e7eb').stroke();
            doc.fillColor('#111827').fontSize(11).font('Helvetica-Bold').text('Rincian Armada Penjemput (Kapasitas Maksimal)', 60, y + 8);

            y += 35;
            const vehiclesList = data.kendaraanList || data.vehicles || [];
            if (vehiclesList.length > 0) {
                doc.fontSize(9);
                // Draw Grid
                const widths = [40, 150, 150, 155];
                const headers = ['No', 'Nomor Polisi', 'Tipe Kendaraan', 'Kapasitas Maks'];
                
                doc.fillColor('#6b7280').font('Helvetica-Bold');
                let currX = 60;
                headers.forEach((h, i) => { doc.text(h, currX, y); currX += widths[i]; });
                
                y += 15;
                doc.font('Helvetica').fillColor('#111827');
                vehiclesList.forEach((v, idx) => {
                    if(y > 700) { doc.addPage(); y = 50; }
                    currX = 60;
                    doc.text((idx + 1).toString(), currX, y); currX += widths[0];
                    doc.font('Helvetica-Bold').text(v.no_polisi || v.plate_number, currX, y); doc.font('Helvetica'); currX += widths[1];
                    doc.text(v.jenis || v.type, currX, y); currX += widths[2];
                    doc.text(`${v.kapasitas_m3 || v.capacity} m³`, currX, y);
                    y += 18;
                });
            } else {
                doc.fontSize(9).font('Helvetica-Oblique').fillColor('#9ca3af').text('Belum ada armada mixer yang ditugaskan.', 60, y);
                y += 20;
            }

            // ================== FOOTER (SIGNATURES) ==================
            y += 50;
            if (y > 650) { doc.addPage(); y = 50; }

            doc.roundedRect(50, y, 495, 100, 8).fill('#f9fafb').strokeColor('#e5e7eb').lineWidth(1).stroke();
            y += 15;
            doc.fillColor('#111827').fontSize(9).font('Helvetica-Bold');
            doc.text('Penerima / Mandor Proyek', 70, y, { align: 'center', width: 130 });
            doc.text('Tim Lapangan (PJ)', 230, y, { align: 'center', width: 130 });
            doc.text('Admin Logistik', 390, y, { align: 'center', width: 130 });

            y += 65;
            doc.moveTo(75, y).lineTo(195, y).lineWidth(1).strokeColor('#111827').stroke();
            doc.moveTo(235, y).lineTo(355, y).lineWidth(1).strokeColor('#111827').stroke();
            doc.moveTo(395, y).lineTo(515, y).lineWidth(1).strokeColor('#111827').stroke();

            // Yellow bottom stripe
            doc.rect(0, 832, 595, 10).fill('#f59e0b');

            doc.end();
            stream.on('finish', () => resolve(`/uploads/${filename}`));
            stream.on('error', (err) => reject(err));
        } catch (error) {
            reject(error);
        }
    });
}

module.exports = { generateInvoicePDF, generateSuratJalanPDF };
