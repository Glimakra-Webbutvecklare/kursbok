# WebSockets: från anslutning till eko

I Ordpop måste servern kunna tala om för båda spelarna att en ballong har försvunnit, även om bara en av dem skickade ett svar. En **WebSocket** är en långlivad anslutning som låter båda sidor skicka meddelanden när de har något att säga.

## Vanlig HTTP jämfört med WebSockets

Tänk dig att Ada tar en ballong och att Bo ska se den nya spelplanen:

- **Vanlig HTTP:** Bos webbläsare skickar en förfrågan om spelplanen och servern svarar. Om Ada tar en ballong efter svaret får Bo inte veta det förrän hans webbläsare frågar igen.
- **WebSockets:** Servern skickar den nya spelplanen direkt till Bos webbläsare över den öppna anslutningen, utan att Bo behöver fråga. Bo kan också skicka sin nästa gissning över samma anslutning.

Läs diagrammet uppifrån och ned. Lägg märke till **vem som skickar nästa meddelande** efter att Ada har tagit ballongen. Skillnaden är inte att HTTP alltid öppnar en ny nätverksanslutning – den kan återanvändas – utan vem som tar initiativet till uppdateringen.

```mermaid
sequenceDiagram
    participant B as Bos webbläsare
    participant S as Server
    rect rgb(128, 128, 128, 0.1)
        Note over B,S: Vanlig HTTP – webbläsaren frågar igen
        B->>S: Hämta spelplanen
        S-->>B: Spelplanen
        Note over S: Ada tar en ballong
        B->>S: Hämta spelplanen igen
        S-->>B: Uppdaterad spelplan
    end
    rect rgb(128, 128, 128, 0.1)
        Note over B,S: Öppen WebSocket – servern skickar direkt
        Note over S: Ada tar en ballong
        S-->>B: Uppdaterad spelplan
        B->>S: Jag gissar på sol
    end
```

## Från HTTP till första ekot

I vårt exempel börjar anslutningen med en HTTP/1.1-förfrågan om protokollbyte (*handshake*). Servern svarar `101 Switching Protocols`. Därefter färdas WebSocket-meddelanden över anslutningen i ramar (*frames*). I JavaScript får du ett `message`-event för ett mottaget meddelande; du behöver inte sätta ihop ramarna själv.

```mermaid
sequenceDiagram
    participant K as Webbläsare
    participant S as Server
    K->>S: GET /ws med Upgrade: websocket
    S-->>K: 101 Switching Protocols
    Note over K: open
    K->>S: Hej!
    S-->>K: Hej!
    Note over K: message med data Hej!
```

## Kör och följ ett meddelande

[Följ installationen på startsidan](index.md) och kör `npm run echo`. Öppna `http://127.0.0.1:3000`, skriv en text och tryck på **Skicka**. Förväntat: sidan visar exempelvis `Servern svarade: Hej!`.

```js
// Utdrag ur echo.html. openSocket() öppnar den lokala WebSocket-adressen /ws.
const socket = openSocket();

socket.addEventListener('message', ({ data }) => {
  document.getElementById('reply').textContent = `Servern svarade: ${data}`;
});

// När användaren skickar formuläret:
if (socket.readyState === WebSocket.OPEN) socket.send(input.value);
```

Serverns del är ännu enklare: den svarar på **samma** anslutning som den fick meddelandet ifrån.

```js
// Utdrag ur serverns meddelandehanterare i ekoläget.
if (mode === 'echo') {
  if (ws.readyState === WebSocket.OPEN) ws.send(raw);
  return;
}
```

Öppna utvecklarverktygen och välj **Network → WS** (namnen kan variera). Ladda om sidan om inget syns. Välj `/ws`: titta under **Headers** efter status `101`, skicka sedan `Hej!` och leta under **Messages** efter samma text i båda riktningarna. Öppna sedan en andra flik. Varje flik har sin egen anslutning. Om du skickar i flik A ska flik B **inte** få ekot.

## När anslutningen ändrar läge

Vid en lyckad anslutning går klienten från **ansluter** till **öppen**. Knappen är bara aktiv medan anslutningen är öppen. Under det läget kan `message` komma flera gånger utan att tillståndet ändras. Om anslutningen misslyckas kan den stängas utan att något `open`-event har inträffat.

```mermaid
flowchart TD
    A[Ansluter: knappen är av] -->|open| B[Öppen: knappen är på]
    B -->|close| C[Stängd: knappen är av]
    A -->|Misslyckad anslutning| C
```

| Händelse | Vad klienten gör |
| --- | --- |
| `open` | Visar att anslutningen är öppen och aktiverar skicka-knappen. |
| `message` | Tar emot och visar svaret. |
| `error` | Visar ett anslutningsfel. |
| `close` | Stänger av skicka-knappen och visar att förbindelsen brutits. |

Prova att stoppa servern. Knappen ska bli inaktiv. Starta servern igen och ladda om sidan. Anslutningen är långlivad, inte permanent, och den öppnas inte automatiskt igen av webbläsarens WebSocket-API.

## Lokalt och publicerat är olika miljöer

I övningen används `ws://` på den egna datorn. För en publicerad HTTPS-sida använder du `wss://`. Klientens `openSocket()` väljer protokoll utifrån sidans adress, men det ersätter inte serverkonfigurationen: kursservern är avsiktligt lokal. En publicerad spelserver behöver bland annat TLS, kontroll av tillåtna ursprung och begränsning av trafik. GitHub Pages kan publicera kursboken och dess filer, men kör inte en Node.js-server åt dig.

**Nästa steg:** [Låt två spelare chatta på samma server](chat.md).
