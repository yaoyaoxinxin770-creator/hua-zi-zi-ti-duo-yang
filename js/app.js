(() => {
  'use strict';
  const { rules, split } = window.FlowerText;
  const $ = id => document.getElementById(id);
  const input = $('text-input');
  let category = 'embedded';
  let selected = rules[0].id;
  let toastTimer;
  let favorites = new Set();
  try {
    const stored = JSON.parse(localStorage.getItem('flower-text-favorites') || '[]');
    if (Array.isArray(stored)) favorites = new Set(stored.filter(id => rules.some(rule => rule.id === id)));
  } catch { /* A blocked storage API must not prevent text generation. */ }

  function showToast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3000);
  }
  function currentText() { return input.value; }
  function nonempty() { return Boolean(currentText().trim()); }
  function output(rule) { return nonempty() && !rule.imageOnly ? rule.convert(currentText()) : ''; }
  const usesPreviewFont = rule => rule.tag === '中文叠加符号' || rule.category === 'embedded';
  function showPreview(element, rule) {
    element.classList.toggle('combining-preview', usesPreviewFont(rule));
    element.classList.toggle('inner-text', rule.category === 'embedded');
    if (rule.imageOnly && nonempty()) {
      if (window.FlowerInlay.canRender(currentText())) element.replaceChildren(window.FlowerInlay.renderCanvas(rule,currentText()));
      else element.textContent = '图片款最多支持 240 字符、24 行，请缩短输入';
    }
    else element.textContent = output(rule);
  }
  // Touch devices and embedded pages often ignore download links, so they get a save sheet instead.
  const directDownload = window.self === window.top && !matchMedia('(pointer: coarse)').matches;
  let sheetReturnFocus = null;
  function openSheet({ title, hint, image, text }) {
    sheetReturnFocus = document.activeElement;
    $('save-sheet-title').textContent = title;
    $('save-sheet-hint').textContent = hint;
    $('save-sheet-image').hidden = !image;
    $('save-sheet-image').src = image || '';
    $('save-sheet-image').alt = image ? title : '';
    $('save-sheet-text').hidden = $('save-sheet-copy').hidden = !text;
    $('save-sheet-text').value = text || '';
    $('save-sheet').hidden = false;
    document.body.classList.add('sheet-open');
    $('save-sheet-close').focus({ preventScroll:true });
  }
  function closeSheet() {
    $('save-sheet').hidden = true;
    document.body.classList.remove('sheet-open');
    $('save-sheet-image').src = '';
    if (sheetReturnFocus && sheetReturnFocus.isConnected) sheetReturnFocus.focus({ preventScroll:true });
  }
  async function savePng(rule) {
    if (!nonempty()) return;
    const imageText = rule.imageOnly ? currentText() : output(rule);
    if (!window.FlowerInlay.canRender(imageText)) {showToast('PNG 最多支持 240 字符、24 行，请缩短输入');return;}
    try {
      if (directDownload) {
        await window.FlowerInlay.save(rule,imageText);
        showToast('已保存透明 PNG，图案位置会保留');
      } else {
        openSheet({ title:rule.name, hint:'长按图片，选择「保存图片」或「添加到照片」。电脑上可右键另存为。', image:await window.FlowerInlay.dataUrl(rule,imageText) });
      }
    } catch { showToast('图片保存失败，请重新打开页面后再试'); }
  }
  function visibleRules() { return rules.filter(rule => category === 'favorites' ? favorites.has(rule.id) : rule.category === category); }
  function selectRule(rule) {
    selected = rule.id;
    $('selected-name').textContent = rule.name;
    showPreview($('selected-output'),rule);
    $('copy-selected').disabled = !nonempty() || rule.imageOnly;
    $('copy-selected').replaceChildren(document.createTextNode(rule.imageOnly ? '这款请保存图片' : '复制这款花字'),node('span','','↗'));
    const canSave = nonempty() && window.FlowerInlay.canRender(rule.imageOnly ? currentText() : output(rule));
    $('save-png').disabled = !canSave;
    $('selected-note').textContent = rule.imageOnly
      ? '爱心 / 小花嵌在字心里，这款是图片，不能作为昵称文字复制。'
      : rule.category === 'embedded' ? '复制的是叠加文字，目标字体可能改变位置；PNG 可保留当前效果。' : '';
    if (nonempty() && !canSave) $('selected-note').textContent += ' PNG 最多支持 240 字符、24 行，请缩短输入。';
    document.querySelectorAll('.style-card').forEach(card => {
      const active = card.dataset.id === selected;
      card.classList.toggle('selected', active);
      card.querySelector('.card-preview').setAttribute('aria-pressed', String(active));
    });
  }

  async function copyText(text) {
    if (!text.trim()) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast('已复制，去粘贴吧 ✿');
        return true;
      }
    } catch { /* Try the offline clipboard fallback. */ }
    const active = document.activeElement;
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('aria-label', '待复制的花字');
    helper.style.cssText = 'position:fixed;top:0;left:-9999px;';
    document.body.append(helper);
    helper.focus(); helper.select();
    let success = false;
    try { success = document.execCommand('copy'); } catch { /* Show a manual-copy option below. */ }
    helper.remove();
    if (active && active.isConnected) active.focus({ preventScroll:true });
    if (success) showToast('已复制，去粘贴吧 ✿');
    else {
      const range = document.createRange();
      range.selectNodeContents($('selected-output'));
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      showToast('浏览器未允许复制，预览文字已选中，请按 Ctrl+C 或长按复制');
    }
    return success;
  }
  function toggleFavorite(rule) {
    if (favorites.has(rule.id)) favorites.delete(rule.id); else favorites.add(rule.id);
    try { localStorage.setItem('flower-text-favorites', JSON.stringify([...favorites])); }
    catch { showToast('当前浏览器无法保存收藏，本次打开仍可使用'); }
    render();
    const restored = Array.from(document.querySelectorAll('.style-card')).find(card => card.dataset.id === rule.id);
    if (restored) restored.querySelector('.favorite-button').focus({ preventScroll:true });
  }
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function render() {
    const list = visibleRules();
    $('char-count').textContent = split(currentText()).length + ' 字符';
    $('style-count').textContent = list.length + ' 款';
    $('download').disabled = !nonempty() || !list.some(rule => !rule.imageOnly);
    const notes = {
      embedded:'10 款可复制的字内叠加 + 4 款字心图案图片。圆环、斜线和波浪在字的中间；图片款请保存 PNG。',
      chinese:'符号分隔与汉字装饰，让中文输入立即有变化。叠加符号只作用于汉字。',
      nickname:'给昵称加一圈小装饰。多行输入会逐行加边框。',
      layout:'保留文字内容，用留白、换行或倒序换一种表达。',
      english: nonempty() && !/[a-z0-9]/i.test(currentText())
        ? '当前输入只有中文或符号，英文花体会保持原样。请切换「字内特效」。'
        : '保留原项目的英文花体；只替换英文字母和数字，中文保持原样。',
      favorites:'点击样式右上角的 ♡ 收藏，下次打开还可以找到。'
    };
    $('category-note').textContent = notes[category];
    $('empty-state').hidden = Boolean(list.length);
    $('empty-state').textContent = '还没有收藏。去喜欢的样式旁点一下 ♡ 吧。';
    const fragment = document.createDocumentFragment();
    list.forEach((rule,index) => {
      const card = node('article','style-card');
      card.dataset.id = rule.id;
      const heading = node('div','card-heading');
      const label = node('div','style-name');
      label.append(node('span','',String(index+1).padStart(2,'0')), document.createTextNode(rule.name));
      const favorite = node('button','favorite-button',favorites.has(rule.id) ? '♥' : '♡');
      favorite.type = 'button';
      favorite.setAttribute('aria-label',(favorites.has(rule.id) ? '取消收藏' : '收藏') + rule.name);
      favorite.setAttribute('aria-pressed',String(favorites.has(rule.id)));
      favorite.addEventListener('click',() => toggleFavorite(rule));
      heading.append(label,favorite);
      const preview = node('button','card-preview');
      showPreview(preview,rule);
      if (!nonempty()) preview.textContent = '先输入一句话…';
      preview.type = 'button';
      preview.setAttribute('aria-label','预览：' + rule.name);
      preview.addEventListener('click',() => selectRule(rule));
      const bottom = node('div','card-bottom');
      const copy = node('button','copy-button',rule.imageOnly ? '保存 PNG ↓' : '复制 ↗');
      copy.type = 'button';
      copy.disabled = !nonempty() || (rule.imageOnly && !window.FlowerInlay.canRender(currentText()));
      copy.setAttribute('aria-label',(rule.imageOnly ? '保存图片：' : '复制：') + rule.name);
      copy.addEventListener('click',() => { selectRule(rule); if (rule.imageOnly) savePng(rule); else copyText(output(rule)); });
      bottom.append(node('span','card-tag',rule.tag),copy);
      card.append(heading,preview,bottom);
      fragment.append(card);
    });
    $('style-grid').replaceChildren(fragment);
    selectRule(rules.find(rule => rule.id === selected) || rules[0]);
  }
  input.addEventListener('input', render);
  $('clear').addEventListener('click',() => { input.value = ''; render(); input.focus(); });
  document.querySelectorAll('[data-sample]').forEach(button => button.addEventListener('click',() => {
    input.value = button.dataset.sample; render(); input.focus();
  }));
  document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click',() => {
    category = button.dataset.category;
    document.querySelectorAll('[data-category]').forEach(other => {
      other.classList.toggle('active',other === button);
      other.setAttribute('aria-pressed',String(other === button));
    });
    const next = visibleRules();
    if (next.length && !next.some(rule => rule.id === selected)) selected = next[0].id;
    render();
  }));
  $('copy-selected').addEventListener('click',() => copyText(output(rules.find(rule => rule.id === selected))));
  $('save-png').addEventListener('click',() => savePng(rules.find(rule => rule.id === selected)));
  $('download').addEventListener('click',() => {
    if (!nonempty()) return;
    const content = visibleRules().filter(rule => !rule.imageOnly).map(rule => '【' + rule.name + '】\r\n' + output(rule)).join('\r\n\r\n');
    if (!directDownload) {
      openSheet({ title:'当前分类的全部花字', hint:'手机上无法直接下载 TXT，点「复制全部」后粘贴到备忘录即可。', text:content.replace(/\r\n/g,'\n') });
      return;
    }
    const blob = new Blob(['\uFEFF' + content],{ type:'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = node('a'); anchor.href = url; anchor.download = '花字小铺-' + category + '.txt';
    document.body.append(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    showToast('已导出当前分类的花字');
  });
  $('save-sheet-close').addEventListener('click', closeSheet);
  $('save-sheet').addEventListener('click', event => { if (event.target === $('save-sheet')) closeSheet(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !$('save-sheet').hidden) closeSheet(); });
  $('save-sheet-copy').addEventListener('click', async () => {
    const text = $('save-sheet-text').value;
    try {
      await navigator.clipboard.writeText(text);
      showToast('已复制，去粘贴吧 ✿');
    } catch {
      $('save-sheet-text').focus();
      $('save-sheet-text').select();
      showToast(document.execCommand('copy') ? '已复制，去粘贴吧 ✿' : '文字已选中，请长按复制');
    }
  });
  render();
  document.fonts.load('60px "Flower Text Preview"').then(render).catch(() => showToast('本地预览字体加载失败，请检查 fonts 文件夹是否完整'));
})();
