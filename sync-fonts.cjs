const fs = require('node:fs');
const path = require('node:path');
const fonts = JSON.parse(fs.readFileSync(path.join(__dirname,'fonts.json'),'utf8'));
fs.writeFileSync(path.join(__dirname,'js/fonts-data.js'),
  '// Derived from upstream fonts.json; MIT license, Copyright (c) 2021 Alan.\nwindow.ENGLISH_FONTS = ' + JSON.stringify(fonts,null,2) + ';\n');
console.log('已同步 ' + fonts.length + ' 款英文样式');
