# Canvas: rita Ordpop och spela lokalt

I chatten uppdaterade vi HTML när ett meddelande kom. Canvas fungerar annorlunda: elementet är en rityta. Om en ballong försvinner behöver vi sudda den gamla bilden och rita den nya. Det är **speltillståndet**, inte det som råkar vara målat, som avgör vilka ord som går att svara på.

## Rita en ballong

Canvas har origo uppe till vänster. X ökar åt höger och y nedåt. Elementets `width` och `height` anger ritkoordinaterna; CSS kan sedan skala hur stor ytan visas på sidan.

```html
<canvas id="board" width="720" height="210"></canvas>
```

```js
// Övningsfragment: rita en första ballong utan en klass.
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
ctx.beginPath();
ctx.ellipse(120, 92, 110, 70, 0, 0, 2 * Math.PI);
ctx.fillStyle = '#c8edff';
ctx.fill();
ctx.fillStyle = '#182030';
ctx.font = '20px system-ui';
ctx.textAlign = 'center';
ctx.fillText('sol', 120, 90);
```

`beginPath()` börjar en ny ritbana. `ellipse()` beskriver formen och `fill()` fyller den. `textAlign = 'center'` centrerar texten runt den x-koordinat som används med `fillText()`.

## Från en bild till tre spelobjekt

Låt varje ballong ha data för `id`, `slot`, `word` och `points`. `id` identifierar ballongen; `slot` anger dess plats. En ny ballong kan ta över platsen men får ett nytt `id`.

![Canvas med origo uppe till vänster. Ballongernas centrum ligger på x 120, 360 och 600, alla med y 92.](ordpop-canvas-koordinater.svg)

Formeln `120 + slot * 240` placerar ballongernas centrum med lika stora mellanrum. Byt ut JavaScript-exemplet ovan mot det här och behåll samma `<canvas>`:

```js
const balloons = [
  { id: 1, slot: 0, word: 'sol', points: 1 },
  { id: 2, slot: 1, word: 'nyckel', points: 2 },
  { id: 3, slot: 2, word: 'självständighet', points: 3 },
];

function drawBalloon(ctx, { slot, word, points }) {
  const x = 120 + slot * 240;
  ctx.beginPath();
  ctx.ellipse(x, 92, 110, 70, 0, 0, 2 * Math.PI);
  ctx.fillStyle = '#c8edff';
  ctx.fill();
  ctx.fillStyle = '#182030';
  ctx.textAlign = 'center';
  ctx.font = '20px system-ui';
  ctx.fillText(word, x, 90, 188);
  ctx.font = '16px system-ui';
  ctx.fillText(`${points} p`, x, 117);
}

function drawBoard(canvas, balloons) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const data of balloons) drawBalloon(ctx, data);
}

const canvas = document.getElementById('board');
drawBoard(canvas, balloons);
```

Prova att anropa `drawBoard(canvas, balloons.filter(({ slot }) => slot !== 1))` efter sista raden. Mitten blir tom, men den sista ballongen stannar på sin plats. I spelet kommer den nya listan från spellogiken. Visa samma ord och poäng i en HTML-lista, så att informationen också går att läsa utan Canvas.

## Ta emot ett svar i HTML

Använd ett vanligt `<form>` med en synlig `<label>`, ett textfält och en knapp. Lyssna på formulärets `submit`, inte på keydown på hela sidan: både Enter i fältet och ett klick på knappen ska fungera. Stoppa sidladdningen med `event.preventDefault()` och skicka texten till spellogiken. Om den matchar ett aktivt ord ändrar logiken spelplanen och poängen. **Först därefter** ritar klienten om. Egna svar och chattmeddelanden ska inte dela textfält.

Kör `npm run local` och öppna `http://127.0.0.1:3000`. Skriv ett ord från spelplanen. Rätt svar ger poäng och byter ord på samma plats så länge det finns reservord. Ett felaktigt ord lämnar planen och poängen oförändrade. Den lokala övningen har ingen motspelare eller timer; svaren stannar i webbläsaren.

## När behövs en animationsloop?

Fasta ballonger ritas om **när något ändras**, inte för varje skärmuppdatering. Om du vill att ballongen ska krympa när den poppas kan du lägga till en kort animation med `requestAnimationFrame`. Använd tidsstämpeln som funktionen får för att räkna ut hur långt animationen har kommit, i stället för att krympa lika mycket per bildruta. Då tar den ungefär lika lång tid på en 60 Hz- och en 120 Hz-skärm. Animationen visar en händelse som redan har hänt i spellogiken; den får inte avgöra vem som får poängen.

**Nästa steg:** [Dela upp ritning och spelregler](oop.md).
