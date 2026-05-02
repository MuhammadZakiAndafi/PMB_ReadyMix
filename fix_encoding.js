const fs = require('fs');
const files = [
  'frontend/src/pages/produksi/ProductionOrderMonitor.jsx',
  'backend/routes/payments.js'
];

files.forEach(file => {
  if (fs.existsSync(file)) {
    let c = fs.readFileSync(file, 'utf8');
    
    // Fix UTF-8 mojibake (ANSI conversion artifacts)
    c = c.replace(/mÂ³/g, 'm³')
         .replace(/â€”/g, '—')
         .replace(/ðŸš›/g, '🚛')
         .replace(/ðŸ“…/g, '📅')
         .replace(/âœ“/g, '✓')
         .replace(/âš¡/g, '⚡')
         .replace(/ðŸ§±/g, '🧱')
         .replace(/ðŸ –ï¸ /g, '🏖️')
         .replace(/ðŸª¨/g, '🪨')
         .replace(/ðŸ’§/g, '💧')
         .replace(/âš ï¸ /g, '⚠️')
         .replace(/Â·/g, '·')
         .replace(/â”€/g, '─'); // for box drawing lines in comments

    fs.writeFileSync(file, c, 'utf8');
    console.log('Fixed', file);
  }
});
