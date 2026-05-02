const fs = require('fs');
const glob = require('glob');

const files = glob.sync('d:/ZAKI-TA/DOKUMEN TA/Ready-mix/frontend/src/pages/**/*.jsx');

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let changed = false;

    // Fix payment document labels mapping
    if (content.includes("doc.type === 'payment_lunas'")) {
        content = content.replace(/doc\.type === 'payment_lunas' \? '💳 Bukti Pelunasan' :/g, "doc.type === 'payment_pelunasan' ? '💳 Bukti Pelunasan' :\n                            doc.type === 'payment_cash' ? '💳 Bukti CASH' :");
        changed = true;
    }

    // Fix document display modal urls (OrderList.jsx, FinanceBookkeeping.jsx, etc)
    if (content.includes("const url = `http://localhost:5000${doc.file_url}`")) {
        content = content.replace(/const url = `http:\/\/localhost:5000\$\{doc\.file_url\}`/g, "const url = `http://127.0.0.1:5000${(doc.file_url||'').replace(/\\\\/g, '/')}`");
        changed = true;
    }

    // Fix raw showDocumentInModal (FinanceVerification.jsx etc)
    if (content.includes("const fileUrl = `http://localhost:5000${docUrl}`;")) {
        content = content.replace(/const fileUrl = `http:\/\/localhost:5000\$\{docUrl\}`;/g, "const fileUrl = `http://127.0.0.1:5000${(docUrl||'').replace(/\\\\/g, '/')}`;");
        changed = true;
    }

    if (changed) {
        fs.writeFileSync(file, content, 'utf8');
        console.log('Patched:', file);
    }
});
