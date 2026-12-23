// Собственные векторные цифры (без внешних шрифтов — одинаково на всех устройствах).
const Digits = (() => {
  // контуры в коробке 100×100; w,h — реальный размер осевой линии
  const G = {
    '0': (c,X,Y) => c.roundBox(0,0,100,100),
    '1': (c,X,Y) => { c.M(18,20); c.L(62,0); c.L(62,100); },
    '2': (c) => { c.M(4,19); c.C(22,-7,96,-7,96,27); c.C(96,48,65,60,3,100); c.L(100,100); },
    '3': (c) => { c.M(6,9); c.C(38,-10,95,-4,93,25); c.C(92,45,70,49,36,49); c.C(75,49,99,57,98,75); c.C(96,105,35,109,3,89); },
    '4': (c) => { c.M(74,100); c.L(74,0); c.L(0,70); c.L(100,70); },
    '5': (c) => { c.M(90,0); c.L(14,0); c.L(8,48); c.C(40,33,100,38,99,70); c.C(98,104,36,110,3,90); },
    '6': (c) => { c.M(86,3); c.C(30,-6,0,27,0,64); c.C(0,112,100,112,100,68); c.C(100,32,30,28,2,56); },
    '7': (c) => { c.M(2,0); c.L(98,0); c.L(36,100); },
    '8': (c) => { c.M(50,0); c.C(104,0,104,47,50,47); c.C(-4,47,-4,0,50,0); c.M(50,47); c.C(112,47,112,100,50,100); c.C(-12,100,-12,47,50,47); },
    '9': (c) => { c.M(14,97); c.C(70,106,100,73,100,36); c.C(100,-12,0,-12,0,32); c.C(0,68,70,72,98,44); }
  };

  function glyph(ctx, ch, x, y, w, h, sw){
    const X = v => x + sw/2 + v/100*(w-sw), Y = v => y + sw/2 + v/100*(h-sw);
    const c = {
      M:(a,b) => ctx.moveTo(X(a),Y(b)),
      L:(a,b) => ctx.lineTo(X(a),Y(b)),
      C:(a,b,d,e,f,g) => ctx.bezierCurveTo(X(a),Y(b),X(d),Y(e),X(f),Y(g)),
      roundBox:() => {
        c.M(50,0); c.C(83,0,100,20,100,50); c.C(100,80,83,100,50,100);
        c.C(17,100,0,80,0,50); c.C(0,20,17,0,50,0); ctx.closePath();
      }
    };
    ctx.lineWidth = sw; ctx.beginPath(); G[ch](c,X,Y); ctx.stroke();
  }

  function colon(ctx, x, y1, y2, r){
    ctx.beginPath();
    ctx.arc(x,y1,r,0,7); ctx.arc(x,y2,r,0,7);
    ctx.fill();
  }

  // координаты — в тех же единицах, что и фон; (0,0) — центр кадра
  function draw(ctx, hh, mm, ss, time){
    ctx.strokeStyle = ctx.fillStyle = '#fff';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    glyph(ctx, hh[0], -340, -73, 126, 147, 23);
    glyph(ctx, hh[1], -196, -73, 116, 147, 23);
    colon(ctx, -52, -32, 56, 15);
    glyph(ctx, mm[0],  -23, -73, 108, 147, 23);
    glyph(ctx, mm[1],  111, -73, 122, 147, 23);
    colon(ctx, 248, -45, -20, 5.5);
    glyph(ctx, ss[0], 262, -66, 42, 51, 8);
    glyph(ctx, ss[1], 311, -66, 39, 51, 8);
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
