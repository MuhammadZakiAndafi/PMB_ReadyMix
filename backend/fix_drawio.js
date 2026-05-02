const fs = require('fs');
let c = fs.readFileSync('generate_drawio.js', 'utf8');
c = c.replace(/\\\\n'/g, "\\n'");
c = c.replace(/\\\\n"/g, '\\n"');
fs.writeFileSync('generate_drawio.js', c);

let xml = fs.readFileSync('ERD_ReadyMix.drawio', 'utf8');
xml = xml.replace(/\\\\n/g, '\\n'); // This was what caused the problem in the first place! The XML output literally contained \n instead of a newline. Wait, replace \\n with actual newline.
xml = xml.replace(/\\n/g, '\n'); 
fs.writeFileSync('ERD_ReadyMix.drawio', xml);
console.log('Fixed');
