import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

/**
 * Format currency
 */
export function formatRupiah(val) {
    if (!val) return 'Rp 0';
    return `Rp ${Number(val).toLocaleString('id-ID')}`;
}

/**
 * Format date
 */
export function formatTanggal(val) {
    if (!val) return '-';
    return new Date(val).toLocaleDateString('id-ID', {
        day: '2-digit', month: '2-digit', year: 'numeric'
    });
}

/**
 * Convert Image URL to Base64 String
 */
async function getBase64ImageFromUrl(imageUrl) {
    try {
        const res = await fetch(imageUrl);
        const blob = await res.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.error('Failed to load image', e);
        return null;
    }
}

/**
 * Export data to Excel file using exceljs
 * @param {Array} data - Array of objects to export
 * @param {Array} columns - Array of { header: 'Display Name', key: 'object_key', Formatter(not fully supported in exceljs if returning string for numbers, we'll map manually) }
 * @param {string} filename - Filename without extension
 * @param {string} sheetName - Sheet name (default: 'Data')
 */
export async function exportToExcel(data, columns, filename, sheetName = 'Data') {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'PMB Ready-Mix System';
    wb.created = new Date();

    const ws = wb.addWorksheet(sheetName, { views: [{ showGridLines: false }] }); // Clean look without background gridlines

    // 1. Dapatkan logo
    const logoBase64 = await getBase64ImageFromUrl('/images/logo.png');
    let titleRowStart = 2;

    if (logoBase64) {
        const logoId = wb.addImage({
            base64: logoBase64,
            extension: 'png',
        });
        // Menyematkan logo di atas kiri (A1 s/d B4 approx)
        ws.addImage(logoId, {
            tl: { col: 0, row: 0 },
            ext: { width: 65, height: 65 }
        });
        titleRowStart = 2; 
    }

    // 2. Tulis Header Perusahaan (Digeser sedikit ke kanan / Kolom B atau C)
    ws.mergeCells('C2:H2');
    const titleCell = ws.getCell('C2');
    titleCell.value = 'PT PANCA MULIA BETON';
    titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFF59E0B' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left' };

    ws.mergeCells('C3:H3');
    const descCell = ws.getCell('C3');
    descCell.value = 'Sistem Informasi Manajemen Produksi & Pengiriman Ready-Mix';
    descCell.font = { name: 'Arial', size: 10, color: { argb: 'FF6B7280' } };
    descCell.alignment = { vertical: 'middle', horizontal: 'left' };

    ws.mergeCells('C4:H4');
    const dateCell = ws.getCell('C4');
    dateCell.value = `Tanggal Unduh Laporan: ${formatTanggal(new Date())}`;
    dateCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF9CA3AF' } };
    
    // Memberikan space sebelum tabel
    const tableHeaderRowIdx = 7;

    // 3. Menulis Table Headers
    const headerRow = ws.getRow(tableHeaderRowIdx);
    columns.forEach((col, idx) => {
        const cell = headerRow.getCell(idx + 1);
        cell.value = col.header.toUpperCase();
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF1F2937' } // Dark gray/bg-slate-800
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
        };
    });
    headerRow.height = 25;

    // 4. Menulis Table Data
    data.forEach((rowRaw, rowIdx) => {
        const dataRow = ws.getRow(tableHeaderRowIdx + 1 + rowIdx);
        columns.forEach((col, colIdx) => {
            const cell = dataRow.getCell(colIdx + 1);
            const val = rowRaw[col.key];

            // Use formatting if column defined it (mostly mapping currency/date to string, but native excel formatting is better. We fallback to formatter)
            let finalVal = col.formatter ? col.formatter(val, rowRaw) : (val ?? '-');
            cell.value = finalVal;

            cell.font = { name: 'Arial', size: 10, color: { argb: 'FF111827' } };
            cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
            cell.border = {
                top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
                left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
                bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
                right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
            };

            // Zebra striping effect
            if (rowIdx % 2 === 1) {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF9FAFB' } };
            }
        });
    });

    // 5. Auto-width Columns (Estimasi Dasar)
    columns.forEach((col, idx) => {
        let maxLen = col.header.length;
        data.forEach(row => {
            const val = col.formatter ? col.formatter(row[col.key], row) : row[col.key];
            const valStr = String(val ?? '');
            if (valStr.length > maxLen) maxLen = valStr.length;
        });
        ws.getColumn(idx + 1).width = Math.min(maxLen + 4, 45); // Set max lebar kolom
    });

    // Export output
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `${filename}.xlsx`);
}
