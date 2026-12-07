# Spelchatten: från en flik till två

Ekoövningen skickade bara tillbaka text till avsändaren. I Ordpop ska båda spelarna kunna hälsa före rundan, skriva under matchen och tacka efteråt. Därför behöver servern veta **vem som är med** och kunna skicka ett meddelande till flera anslutningar (*broadcast*).

## Kör chatten

Stoppa ekoservern och kör `npm run chat` från `examples/ordpop/`. Öppna `http://127.0.0.1:3000` i två flikar. Gå med som **Ada** respektive **Bo**. När Ada skickar `Hej!` ska meddelandet visas till höger hos Ada, märkt **Du**, och till vänster hos Bo, märkt **Ada**. Stäng Bos flik. Den ska försvinna från listan över anslutna, och Ada ska få besked i chatten.

## Ett format för meddelanden

En WebSocket kan transportera text. För att skilja på namn och chatt skickar vi JavaScript-objekt som **JSON**: `JSON.stringify` före sändning och `JSON.parse` vid mottagning. Fältet `type` avgör vilken kod som hanterar meddelandet.

| Riktning | Exempel | Betydelse |
| --- | --- | --- |
| Klient → server | `{ "type": "join", "name": "Ada" }` | Jag vill gå med under det här visningsnamnet. |
| Server → en klient | `{ "type": "joined", "id": "…" }` | Du är med; här är ditt tilldelade ID. |
| Klient → server | `{ "type": "chat", "text": "Hej!" }` | Jag vill skicka den här texten. |
| Server → rummet | `{ "type": "chat", "senderId": "…", "name": "Ada", "text": "Hej!" }` | Visa ett meddelande från den här spelaren. |

Så här färdas `Hej!` när båda redan har gått med. Till skillnad från ekot skickas svaret **både** till avsändarens anslutning och till den andra anslutningen.

```mermaid
sequenceDiagram
    participant A as Adas flik
    participant S as Server
    participant B as Bos flik
    A->>S: chat med texten Hej!
    S->>S: Hämta namn och ID för Adas anslutning
    S-->>A: chat med Adas ID, namn och text
    S-->>B: Samma chat-meddelande
    Note over A: Visar Du
    Note over B: Visar Ada
```

Båda får samma `senderId`, men bara Ada har fått det ID:t som sitt eget i `joined`. Därför blir samma text märkt **Du** i ena fliken och **Ada** i den andra.

Servern skickar även `presence` vid förändringar i deltagarlistan, `notice` när någon lämnar och `error` till avsändaren om ett meddelande avvisas.

## Servern kopplar namn till anslutning

Servern lagrar ett ID och visningsnamn för varje anslutning i en `Map`, med WebSocket-objektet som nyckel. När ett chattmeddelande kommer använder servern namnet från den mappen, inte ett namn i chattmeddelandet. Ett visningsnamn är inte ett konto eller en verifierad identitet.

```js
// Utdrag ur server.js: här är JSON redan tolkat och kontrollerat.
const player = players.get(ws);
if (!player) return fail('Gå med med ett visningsnamn först.');

if (message.type === 'chat') {
  const text = typeof message.text === 'string' ? message.text.trim() : '';
  if (!text || text.length > 200) {
    return fail('Skriv ett chattmeddelande på 1–200 tecken.');
  }
  broadcast({ type: 'chat', senderId: player.id, name: player.name, text });
  return;
}
```

`broadcast` går igenom alla spelare som har gått med i rummet, inklusive avsändaren. Serverns `send` kontrollerar att anslutningen fortfarande är öppen. När någon kopplar från tas anslutningen bort ur mappen. Ofullständig eller ogiltig JSON och okända meddelandetyper avvisas. Även om HTML-fältet redan har en maxlängd behöver **servern** kontrollera längden igen.

## Klienten visar text på ett säkert sätt

```js
// Förkortat utdrag ur app.js.
function appendMessage(text) {
  const item = document.createElement('li');
  item.textContent = text;
  document.getElementById('messages').append(item);
}
```

Klienten jämför meddelandets `senderId` med sitt eget ID från `joined` för att placera egna meddelanden till höger. Jämför inte visningsnamnen: två spelare kan ha samma namn. Med `textContent` eller en textnod visas tecken som `<` och `>` som text. `innerHTML` skulle i stället tolka innehållet som HTML, vilket är olämpligt för användartext. Prova att chatta `Hej <världen>` och kontrollera att hela texten visas.

**Att behålla i Ordpop:** spelet använder samma två chattmeddelanden och samma visning av chatten. Svarsfältet och chattfältet har varsitt formulär; Enter skickar bara det formulär som har fokus.

**Nästa steg:** [Rita den lokala spelplanen med Canvas](canvas.md).
