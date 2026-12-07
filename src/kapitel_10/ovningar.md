# Praktiska övningar: bygg och testa Ordpop

Arbeta i ordning och jämför vid behov med den körbara referensen. Läs klart-kriteriet innan du tittar på ledtråden. Kör bara ett av projektets fyra lägen åt gången.

## 1. WebSocket-eko

Bygg ett formulär som skickar vanlig text via WebSocket. Visa serverns svar och anslutningens status.

**Klart när:** skickad text kommer tillbaka i samma flik, men inte till en annan flik. När servern stoppas går det inte längre att skicka.

<details>
<summary>Ledtråd</summary>

Svara på den lokala `ws` som tog emot meddelandet. Stäng av skicka-knappen vid `close` och kontrollera `readyState` innan sändning. Jämför med `echo.html` och ekogrenen i `server.js`.

</details>

## 2. Spelchatt

Lägg till visningsnamn och JSON-meddelanden. Bygg en lista över anslutna och ett chattflöde.

**Klart när:** Ada och Bo ser samma chattmeddelanden. `Hej <vän>` visas som ren text. När Bo stänger sin flik uppdateras listan hos Ada.

<details>
<summary>Ledtråd</summary>

Spara visningsnamnet i en `Map` där anslutningen är nyckel. Vid chatt hämtar du namnet därifrån. Skapa ett `li` med `textContent` på klienten. Jämför med `chat`-grenen i `server.js` och `appendMessage()` i `app.js`.

</details>

## 3. Lokala ordballonger

Rita tre ballonger och visa samma ord och poängvärden i en HTML-lista. Lägg till ett svarsfält. Prova att först rita med en funktion och sedan flytta ritkoden till en `Balloon`-klass.

**Klart när:** rätt ord ger rätt antal poäng och ersätts av ett annat ord. Fel ord ger inga poäng. Enter fungerar likadant före och efter refaktoreringen.

<details>
<summary>Ledtråd</summary>

Börja med tre objekt och ett fast x-värde per plats. Matcha mot objektens `word`. Rita om först efter att spelreglerna har ändrat tillståndet. Jämför med `round.js` och `balloon.js`.

</details>

## 4. Två spelare, en spelplan

Lägg till `guess` och `state` i ditt WebSocket-protokoll utan att ta bort chatten. Låt servern fördela poängen och bestämma när en ny runda startar eller slutar.

**Klart när:** två flikar ser samma aktiva ord och poäng. Vid väntan och efter slutsignalen är ordsvaren avstängda men chatten är fortfarande aktiv.

**Testa i webbläsaren** med `npm run game`. Använd två flikar, eller öppna två fönster sida vid sida:

| Gör så här | Förväntat resultat |
| --- | --- |
| Öppna en tredje flik och försök gå med. | Den tredje spelaren får besked att rummet är fullt. |
| Skriv ett ord som inte finns på spelplanen. | Ingen poäng och ingen ändring på spelplanen. |
| Skriv samma aktiva ord i båda flikarna och skicka båda svaren. | Bara en får poäng. Samma ersättningsord visas i båda flikarna. |
| Vänta på slutsignalen och skicka sedan ett chattmeddelande. | Svarsfältet är avstängt, men meddelandet kommer fram. |
| Stäng en av de två spelarnas flikar. | Den andra får besked i chatten och spelplanen går tillbaka till vänteläget. |

**Testa utan gränssnittet** med `npm test` i `examples/ordpop/`. Testerna startar egna servrar på lediga portar. Läs `ordpop.test.js` för att se vad som kontrolleras:

| Test | Vad du lär dig av det |
| --- | --- |
| Samma ord från två anslutningar | Bara ett svar godkänns och den sammanlagda poängen går upp exakt en gång. |
| Svar precis vid sluttiden samt svar efter att matchen är slut | Svaret stängs ute av spelreglerna även om en klient skulle kunna skicka det. I webbläsaren ser du främst att fältet stängs av. |
| Ogiltig JSON följd av ett giltigt chattmeddelande | Servern skickar ett felmeddelande men nästa giltiga meddelande kommer fortfarande fram. Lägg gärna till ett test för en okänd `type` och kontrollera att även den avvisas. |

<details>
<summary>Ledtråd till samtidighetstestet</summary>

Fyll i ordet i båda fönstren innan du skickar något. Skicka svaren så tätt du kan. Kontrollera summan av poängen, inte vilken flik som vann: om ordet var värt 2 poäng ska summan öka med 2, inte 4.

</details>

## Fördjupning: välj en utmaning

- **Poppanimation:** jämför ballongernas `id` före och efter en uppdatering och rita en kort lokal effekt för den som försvann. Styr effekten med tidsstämpeln från `requestAnimationFrame`. Inget extra WebSocket-meddelande behövs.
- **Spela igen:** låt båda spelarna markera sig redo efter resultatet. Det ska inte gå att starta innan båda är redo. Chatten ska vara kvar när spelplanen nollställs.
- **Flera rum:** låt två par spela samtidigt. Testa att en chatt eller ett ordsvar i ett rum inte påverkar det andra.

**Nästa steg:** [Förklara dina beslut som i en teknisk intervju](teknisk-intervju.md).
