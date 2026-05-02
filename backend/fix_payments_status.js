const fs = require('fs');
let c = fs.readFileSync('routes/payments.js', 'utf8');

const OLD = "Tentukan status pesanan berikutnya\r\n        let newStatus = '';\r\n        if (pb.jenis === 'pelunasan') {\r\n            // Pelunasan disetujui -> menunggu konfirmasi akhir admin keuangan\r\n            // Tidak langsung selesai - harus ada konfirmasi eksplisit dari keuangan\r\n            newStatus = 'menunggu_konfirmasi_selesai';\r\n        } else {\r\n            // dp atau tunai \u2192 antrian produksi\r\n            newStatus = 'antrian_produksi';\r\n        }";

const NEW = "Tentukan status pesanan berikutnya\r\n        let newStatus = '';\r\n        if (pb.jenis === 'pelunasan' || pb.jenis === 'tunai') {\r\n            newStatus = 'menunggu_konfirmasi_selesai';\r\n        } else {\r\n            // dp -> antrian produksi\r\n            newStatus = 'antrian_produksi';\r\n        }";

// find the problematic arrow character
const idx = c.indexOf('dp atau tunai');
console.log('Arrow char:', c.charCodeAt(idx + 13), c.charCodeAt(idx + 14), c.charCodeAt(idx + 15));

// Build exact old string by using what's in the file
const OLD2 = c.slice(c.indexOf('Tentukan status pesanan berikutnya'), c.indexOf("'antrian_produksi';\r\n        }") + "'antrian_produksi';\r\n        }".length);
const NEW2 = "Tentukan status pesanan berikutnya\r\n        let newStatus = '';\r\n        if (pb.jenis === 'pelunasan' || pb.jenis === 'tunai') {\r\n            newStatus = 'menunggu_konfirmasi_selesai';\r\n        } else {\r\n            // dp -> antrian produksi\r\n            newStatus = 'antrian_produksi';\r\n        }";

c = c.replace(OLD2, NEW2);
fs.writeFileSync('routes/payments.js', c);
console.log('done');
