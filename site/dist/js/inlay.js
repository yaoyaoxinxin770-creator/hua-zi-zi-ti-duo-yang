/* Canvas exports preserve the local font and the position of inlaid motifs. */
(() => {
  'use strict';
  const { split, hasHan } = window.FlowerText;
  const family = '"Flower Text Preview","Microsoft YaHei",sans-serif';
  const canRender = text => split(text).length <= 240 && text.split('\n').length <= 24;
  function drawMotif(ctx, pattern, x, y, size) {
    ctx.save(); ctx.translate(x,y); ctx.scale(size,size);
    ctx.beginPath();
    if (pattern === 'heart') {
      ctx.moveTo(0,.38); ctx.bezierCurveTo(-.95,-.2,-.55,-.85,0,-.38);
      ctx.bezierCurveTo(.55,-.85,.95,-.2,0,.38); ctx.closePath();
    } else if (pattern === 'star') {
      for (let i=0;i<10;i++) {
        const angle=-Math.PI/2+i*Math.PI/5, radius=i%2 ? .24 : .57;
        if (!i) ctx.moveTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
        else ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
      }
      ctx.closePath();
    } else if (pattern === 'flower') {
      for (let i=0;i<5;i++) {
        const angle=i*Math.PI*2/5;
        const px=Math.cos(angle)*.3, py=Math.sin(angle)*.3;
        ctx.moveTo(px+.25,py);ctx.arc(px,py,.25,0,Math.PI*2);
      }
    } else {
      ctx.arc(0,0,.46,0,Math.PI*2);
    }
    ctx.lineJoin='round'; ctx.lineCap='round';
    // A narrow light edge separates the motif from the Chinese strokes below it.
    ctx.strokeStyle='#fff'; ctx.lineWidth=.23; ctx.stroke();
    ctx.fillStyle={heart:'#d36188',star:'#c79a39',flower:'#9670ac',bubble:'#738ec2'}[pattern];
    if (pattern === 'bubble') {ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.15;ctx.stroke();}
    else ctx.fill();
    if (pattern === 'flower') {ctx.beginPath();ctx.arc(0,0,.12,0,Math.PI*2);ctx.fillStyle='#e8c77a';ctx.fill();}
    ctx.restore();
  }
  function renderCanvas(rule, text, fontSize=60) {
    if (!canRender(text)) throw new Error('图片款最多支持 240 字符、24 行');
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    const font=(rule.imageOnly ? '700 ' : '400 ')+fontSize+'px '+family;
    ctx.font=font;
    const maxWidth=fontSize*12, rows=[];
    // Wrap by grapheme so complex emoji and combining sequences stay intact.
    for (const line of text.split('\n')) {
      let row='';
      for (const token of split(line)) {
        if (row && ctx.measureText(row+token).width > maxWidth) {rows.push(row);row='';}
        row+=token;
      }
      rows.push(row);
    }
    const rowWidths=rows.map(row=>ctx.measureText(row).width);
    const width=Math.max(fontSize,...rowWidths)+fontSize;
    const height=rows.length*fontSize*1.65+fontSize*.7;
    const scale=2;
    canvas.width=Math.ceil(width*scale); canvas.height=Math.ceil(height*scale);
    canvas.style.width=width+'px'; canvas.style.height=height+'px';
    ctx.scale(scale,scale); ctx.font=font; ctx.fillStyle='#322c39';ctx.textBaseline='alphabetic';
    rows.forEach((row,index)=> {
      const start=(width-rowWidths[index])/2, baseline=fontSize*1.18+index*fontSize*1.65;
      ctx.fillText(row,start,baseline);
      if (rule.imageOnly) {
        let cursor=start;
        for (const token of split(row)) {
          const advance=ctx.measureText(token).width;
          if (hasHan(token)) drawMotif(ctx,rule.pattern,cursor+advance*.5,baseline-fontSize*.36,fontSize*.28);
          cursor+=advance;
        }
      }
    });
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',rule.name+'：'+text);
    return canvas;
  }
  async function exportCanvas(rule,text) {
    await document.fonts.load('60px '+family,text);
    await document.fonts.ready;
    return renderCanvas(rule,text);
  }
  async function save(rule,text) {
    const canvas=await exportCanvas(rule,text);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if (!blob) throw new Error('PNG生成失败');
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download='花字小铺-'+rule.name+'.png';document.body.append(anchor);
    anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  // Phones and embedded viewers often block file downloads; a data URL image can be long-pressed to save.
  async function dataUrl(rule,text) { return (await exportCanvas(rule,text)).toDataURL('image/png'); }
  window.FlowerInlay={ renderCanvas,save,dataUrl,canRender };
})();
