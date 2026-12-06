# WebSockets: från anslutning till eko

I Ordpop måste servern kunna tala om för båda spelarna att en ballong har försvunnit, även om bara en av dem skickade ett svar. En **WebSocket** är en långlivad anslutning som låter båda sidor skicka meddelanden när de har något att säga.

## HTTP, WebSockets och SSE

Med vanlig HTTP startar klienten en förfrågan och servern svarar. Flera förfrågningar kan återanvända samma nätverksanslutning; det är inte samma sak som att servern får skicka fristående meddelanden när den vill. Du kan fråga efter uppdateringar med jämna mellanrum (*polling*), men varje fråga får ett eget svar även om inget har hänt. Med [Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events) kan servern strömma uppdateringar till klienten via HTTP. Det kan räcka för en resultattavla som bara läser data. WebSockets passar här eftersom båda sidor ofta behöver skicka nya meddelanden.

I vårt exempel börjar anslutningen med en HTTP/1.1-förfrågan om protokollbyte (*handshake*). Servern svarar `101 Switching Protocols`. Därefter färdas WebSocket-meddelanden över anslutningen i ramar (*frames*). I JavaScript får du ett `message`-event för ett mottaget meddelande; du behöver inte sätta ihop ramarna själv.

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

Öppna utvecklarverktygen och välj **Network → WS → Messages** (namnen kan variera). Ladda om sidan om inget syns. Öppna `/ws` och leta efter samma text i båda riktningarna. Öppna sedan en andra flik. Om du skickar i flik A ska flik B **inte** få ekot.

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
