// Цифры часов.
const Digits = (() => {
  // шрифт Core Sans N SC (assets/font.ttf); адрес считается от страницы
  const face = new FontFace('ClockFont', 'url(assets/font.ttf)');
  document.fonts.add(face);
  let ready = false;
  face.load().then(() => ready = true).catch(() => ready = true); // при ошибке — системный шрифт

  function text(ctx, str, x, y, size){
    ctx.font = size + 'px ClockFont, system-ui, sans-serif';
    // цифры по одной в равные ячейки, чтобы время не «дрожало»
    for(const ch of str){
      ctx.fillText(ch, x, y);
      x += size * (ch === ':' ? .336 : .672);
    }
  }

  // координаты — в тех же единицах, что и фон; (0,0) — центр кадра
  function draw(ctx, hh, mm, ss, time){
    if(!ready) return;
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    text(ctx, hh, -345.8, 73, 206);
    text(ctx, ':', -86.7, 64, 206);
    text(ctx, mm, -36.6, 73, 206);
    text(ctx, ':' + ss, 236.6, -16, 70);
    // бегущий полупрозрачный блик по цифрам
    const x = ((time*110) % 1300) - 650;
    const g = ctx.createLinearGradient(x-260, -90, x+260, 90);
    g.addColorStop(0,'rgba(0,0,0,1)');
    g.addColorStop(.5,'rgba(0,0,0,.72)');
    g.addColorStop(1,'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = g;
    ctx.fillRect(-700,-200,1400,400);
    ctx.globalCompositeOperation = 'source-over';
  }
  return {draw};
})();
