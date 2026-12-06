const colors = ['#c8edff', '#dfd4ff', '#ffdca8'];

// Ett ritobjekt, inte serverns speltillstånd.
export class Balloon {
  constructor({ slot, word, points }) {
    this.x = 120 + slot * 240;
    this.word = word;
    this.points = points;
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.ellipse(this.x, 92, 110, 70, 0, 0, 2 * Math.PI);
    ctx.fillStyle = colors[this.points - 1];
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(this.x, 162);
    ctx.lineTo(this.x - 8, 185);
    ctx.lineTo(this.x + 5, 201);
    ctx.strokeStyle = '#182030';
    ctx.stroke();
    ctx.fillStyle = '#182030';
    ctx.textAlign = 'center';
    ctx.font = '20px system-ui';
    ctx.fillText(this.word, this.x, 90, 188);
    ctx.font = '16px system-ui';
    ctx.fillText(`${this.points} p`, this.x, 117);
  }
}

export function drawBoard(canvas, balloons) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const data of balloons) new Balloon(data).draw(ctx);
}
