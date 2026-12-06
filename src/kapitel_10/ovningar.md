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

| Test | Förväntat resultat |
| --- | --- |
| En tredje spelare försöker gå med. | Spelaren får besked att rummet är fullt. |
| Ett ord som inte finns på spelplanen skickas. | Ingen poäng och ingen ändring på spelplanen. |
| Två spelare skickar samma aktiva ord nästan samtidigt. | Bara en får poäng. Samma ersättningsord visas i båda flikarna. |
| Ett ord skickas efter sluttiden. | Servern avvisar svaret, även om klienten ännu inte visar resultatet. |
| En spelare stänger sin flik. | Den andra får besked i chatten och spelplanen går tillbaka till vänteläget. |
| Klienten skickar ogiltig JSON eller en okänd typ. | Den får ett felmeddelande; giltiga meddelanden fortsätter fungera. |

<details>
<summary>Ledtråd till samtidighetstestet</summary>

Öppna två fönster sida vid sida, fyll i samma ord i båda och skicka det från båda så tätt du kan. Kontrollera summan av poängen, inte vilken flik som vann. Kör även `npm test` i projektmappen: referensens automatiska test skickar samma ord från två anslutningar och kontrollerar resultatet.

</details>

## Fördjupning: välj en utmaning

- **Poppanimation:** jämför ballongernas `id` före och efter en uppdatering och rita en kort lokal effekt för den som försvann. Styr effekten med tidsstämpeln från `requestAnimationFrame`. Inget extra WebSocket-meddelande behövs.
- **Spela igen:** låt båda spelarna markera sig redo efter resultatet. Det ska inte gå att starta innan båda är redo. Chatten ska vara kvar när spelplanen nollställs.
- **Flera rum:** låt två par spela samtidigt. Testa att en chatt eller ett ordsvar i ett rum inte påverkar det andra.

**Nästa steg:** [Förklara dina beslut som i en teknisk intervju](teknisk-intervju.md).
