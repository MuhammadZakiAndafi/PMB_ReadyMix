const fs = require('fs');
let content = fs.readFileSync('routes/payments.js', 'utf8');

// Fix the pelunasan status flow
const OLD = `        if (pb.jenis === 'pelunasan') {
            newStatus = 'selesai';`;
const NEW = `        if (pb.jenis === 'pelunasan') {
            // Pelunasan disetujui -> menunggu konfirmasi akhir admin keuangan
            // Tidak langsung selesai - harus ada konfirmasi eksplisit dari keuangan
            newStatus = 'menunggu_konfirmasi_selesai';`;

if (content.includes(OLD)) {
    content = content.replace(OLD, NEW);
    fs.writeFileSync('routes/payments.js', content);
    console.log('Done: payments.js updated');
} else {
    // Try CRLF version
    const OLD_CRLF = OLD.replace(/\n/g, '\r\n');
    const NEW_CRLF = NEW.replace(/\n/g, '\r\n');
    if (content.includes(OLD_CRLF)) {
        content = content.replace(OLD_CRLF, NEW_CRLF);
        fs.writeFileSync('routes/payments.js', content);
        console.log('Done (CRLF): payments.js updated');
    } else {
        console.log('Pattern not found. Content snippet:');
        const idx = content.indexOf('if (pb.jenis');
        console.log(JSON.stringify(content.substring(idx, idx+100)));
    }
}
