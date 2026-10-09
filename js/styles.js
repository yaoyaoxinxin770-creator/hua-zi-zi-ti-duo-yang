/* Chinese decoration rules; English mapping data comes from the MIT upstream project. */
(() => {
  'use strict';
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh', { granularity: 'grapheme' }) : null;
  const split = text => segmenter ? Array.from(segmenter.segment(text), x => x.segment) : Array.from(text);
  const hasHan = text => /\p{Script=Han}/u.test(text);
  const mapHan = (text, transform) => split(text).map(c => hasHan(c) ? transform(c) : c).join('');
  const decorateMark = mark => text => mapHan(text, c => {
    const missing = Array.from(mark).filter(m => !c.includes(m)).join('');
    return c + missing;
  });
  const eachLine = (text, transform) => text.split('\n').map(line => line.trim() ? transform(line) : line).join('\n');
  const joinWith = separator => text => eachLine(text, line => {
    const tokens = split(line);
    return tokens.map((c, i) => c + (i < tokens.length - 1 && !/\s/u.test(c) && !/\s/u.test(tokens[i + 1]) ? separator : '')).join('');
  });
  const frame = (left, right) => text => eachLine(text, line => left + line + right);
  const rules = [];
  function add(id, name, category, convert, tag = '可复制文字') { rules.push({ id, name, category, convert, tag }); }
  [
    ['inner-ring','字心小圆环','\u20d8'], ['inner-short-slash','字心小斜线','\u0337'],
    ['inner-double-slash','字内双斜线','\u20eb'], ['inner-cross','字心交叉线','\u0337\u20e5'],
    ['inner-wave','字中小波浪','\u0334'], ['inner-long-slash','斜线穿过字','\u0338'],
    ['inner-vertical','竖线嵌字','\u20d2'], ['inner-double-vertical','双竖线嵌字','\u20e6'],
    ['inner-stroke','字心短横线','\u0335'], ['inner-arrow','箭头穿过字','\u20ea']
  ].forEach(([id,name,mark]) => add(id,name,'embedded',decorateMark(mark),'字内叠加 · 可复制'));
  [ ['heart','字心爱心'], ['star','字心小星星'], ['flower','字心小花'], ['bubble','字心彩色圆环'] ]
    .forEach(([pattern,name]) => {
      rules.push({ id:'inlay-'+pattern, name, category:'embedded', imageOnly:true, pattern,
        convert:text => text, tag:'字心图案 · 仅图片' });
    });
  add('flower', '小花朵', 'chinese', joinWith('✿'));
  add('sparkle', '闪闪星光', 'chinese', joinWith('✧'));
  add('heart', '心动时刻', 'chinese', joinWith('♡'));
  add('star', '小小星星', 'chinese', joinWith('⋆'));
  add('dot', '轻轻点缀', 'chinese', joinWith('·'));
  add('diamond', '菱形光点', 'chinese', joinWith('◇'));
  add('clover', '幸运四叶草', 'chinese', joinWith('♧'));
  add('tiny-heart', '甜甜爱心', 'chinese', joinWith('♥'));
  add('underline', '单下划线', 'chinese', decorateMark('\u0332'), '中文叠加符号');
  add('double-underline', '双下划线', 'chinese', decorateMark('\u0333'), '中文叠加符号');
  add('strike', '横线穿字', 'chinese', decorateMark('\u0336'), '中文叠加符号');
  add('wave-below', '下方小波浪', 'chinese', decorateMark('\u0330'), '中文叠加符号');
  add('arrow-below', '下方小箭头', 'chinese', decorateMark('\u034e'), '中文叠加符号');
  add('dot-below', '下方小圆点', 'chinese', decorateMark('\u0323'), '中文叠加符号');
  add('brackets', '逐字方括号', 'chinese', text => mapHan(text, c => '【' + c + '】'));
  add('corners', '逐字小角框', 'chinese', text => mapHan(text, c => '『' + c + '』'));
  add('parentheses', '逐字圆括号', 'chinese', text => mapHan(text, c => '(' + c + ')'));
  add('flower-frame', '花间小字', 'chinese', frame('✿ ', ' ✿'));
  [
    ['wings','梦幻翅膀','꧁༺','༻꧂'], ['floral','花朵边框','❀༉ ', ' ༉❀'],
    ['heart-frame','温柔爱心','♡₊˚ ', ' ˚₊♡'], ['moon','月亮来信','☾ ', ' ☽'],
    ['stars','星河环绕','✧･ﾟ ', ' ﾟ･✧'], ['cloud','云朵昵称','☁︎ ', ' ☁︎'],
    ['ribbon','蝴蝶结','୨୧ ', ' ୨୧'], ['minimal','极简方框','「 ', ' 」'],
    ['cat','猫猫耳朵','ฅ^•ﻌ•^ฅ ', ' ♡'], ['angel','小天使','ʚ ', ' ɞ'],
    ['music','音乐心情','♪ ', ' ♫'], ['sun','阳光昵称','☀︎ · ', ' · ☀︎']
  ].forEach(([id,name,left,right]) => add(id,name,'nickname',frame(left,right)));
  add('vertical','一字一行','layout',text => eachLine(text,line => split(line).join('\n')), '含换行');
  add('spaces','字间留白','layout',joinWith(' '));
  add('wide-space','宽宽留白','layout',joinWith('　'));
  add('reverse','倒序文字','layout',text => eachLine(text,line => split(line).reverse().join('')));
  add('sign','文字小牌','layout',frame('┌─ ✦ ─┐\n', '\n└─ ✦ ─┘'), '含换行');
  const labels = { Bubbles:'圆圈英文', BubbleBlack:'黑色圆圈', Parenthesis:'括号英文', SuperScript:'上标英文', FullWidth:'全角英文', MathBold:'粗体英文', MathItalic:'粗斜体英文', MathSans:'无衬线英文', MathSansItalic:'无衬线斜体', MathSansBold:'无衬线粗体', MathSansBoldItalic:'无衬线粗斜体', Fraktur:'哥特英文', FrakturBold:'粗体哥特', Monospace:'等宽英文', Script:'手写英文', ScriptBold:'粗体手写', DoubleStruck:'双线英文', Squared:'方块英文' };
  for (const font of window.ENGLISH_FONTS || []) {
    const reference = ['abcdefghijklmnopqrstuvwxyz','ABCDEFGHIJKLMNOPQRSTUVWXYZ','0123456789'];
    const sets = [font.fontLower,font.fontUpper,font.fontDigits].map((value,i) => Array.isArray(value) ? value : Array.from(value || reference[i]));
    const mapping = new Map();
    reference.forEach((letters,i) => Array.from(letters).forEach((letter,j) => mapping.set(letter,sets[i][j] || letter)));
    add('english-' + font.fontName, labels[font.fontName] || font.fontName, 'english', text => Array.from(text,c => mapping.get(c) || c).join(''), font.experimentalFont ? '英文 · 实验样式' : '仅转换英文 / 数字');
  }
  window.FlowerText = { rules, split, hasHan };
})();
