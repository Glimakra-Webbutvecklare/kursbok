# Objektorienterad programmering: ge ritkoden ett eget ansvar

När den lokala Ordpop-versionen fungerar kan du förbättra strukturen utan att ändra spelet. Använd refaktoreringen för att skilja på **vad som finns på spelplanen** och **hur det ritas**.

## Data först

En ballong behöver bara data för att kunna skickas mellan server och klient:

```js
const data = { id: 7, slot: 0, word: 'sol', points: 1 };
```

Det här objektet går att omvandla till JSON. När klienten tar emot det får den tillbaka ett vanligt objekt, inte en instans med egna metoder. Servern behöver varken en Canvas eller en ritmetod för att avgöra att `sol` ger en poäng.

## En klass för ritningen

```js
// Utdrag ur balloon.js.
export class Balloon {
  constructor({ slot, word, points }) {
    this.x = 120 + slot * 240;
    this.word = word;
    this.points = points;
  }

  draw(ctx) {
    // Rita ellips, ord och poäng med metoderna från Canvas-lektionen.
  }
}
```

`new Balloon(data)` skapar en instans. Konstruktorn härleder ballongens x-position från platsen. När klienten ritar spelplanen kan den skapa ett ritobjekt för varje aktiv ballong och anropa `draw(ctx)`. Metoden ändrar bilden, inte spelarens poäng.

En klass är **ett** sätt att samla data och beteende. En funktion som `drawBalloon(ctx, data)` fungerar också. I projektet delar klassen ritkod mellan alla svårighetsnivåer; svårare ord behöver inte en egen underklass bara för att färgen och poängen skiljer sig.

## Testa spelregler utan Canvas

I `round.js` finns rundans tillstånd och regler. Du kan starta en lokal runda med en spelare, använda två i nätverksversionen och testa båda utan `document` eller `canvas`:

```js
// Kort exempel för en JS-modul i projektmappen.
import { createRound } from './round.js';

const round = createRound([{ id: 'ada', name: 'Ada' }], { minimumPlayers: 1 });
const { word, points } = round.state.balloons[0];
round.guess('ada', word);
console.assert(round.state.players[0].score === points);
```

Jämför före och efter refaktoreringen: ger samma ord samma poäng? Går det fortfarande att skicka via Enter? Ett lyckat resultat här innebär att koden har fått tydligare ansvar, inte att en ny funktion har lagts till.

**Nästa steg:** [Låt två klienter dela en serverstyrd runda](multiplayer.md).
