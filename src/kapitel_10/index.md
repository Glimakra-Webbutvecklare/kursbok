# Spelutveckling och WebSockets: Ordpop

Öppna samma spel i två flikar. Skriv ett av orden på spelplanen i den ena. Ballongen försvinner i **båda** flikarna, men bara en spelare får poäng. Varför måste servern avgöra vem som hann först? Det är frågan du ska kunna besvara när du har byggt **Ordpop**.

![Ordpop under en pågående match: spelplan med tre ordballonger, nedräkning, poänglista och en separat spelchatt.](ordpop-match.png)

*En match sedd från Adas flik. Hon har just fått två poäng för ett rätt svar. Till vänster skickar spelarna ordsvar; till höger chattar de utan att påverka poängen.*

## Spelet

Två spelare går med med varsitt visningsnamn. De kan chatta medan de väntar, under matchen och efter resultatet. När båda är med startar en runda på 60 sekunder. Tre ballonger visas på spelplanen, en per svårighetsnivå:

| Exempelord | Poäng |
| --- | ---: |
| `sol` | 1 |
| `nyckel` | 2 |
| `självständighet` | 3 |

Skriv ett ord i **svarsfältet** och tryck Enter. Det första korrekta svaret som når servern ger poäng. Ballongen ersätts av ett nytt ord från samma nivå så länge det finns sådana kvar. Ett ord används högst en gång per runda. När tiden tar slut (eller alla ord är tagna) vinner den med flest poäng. Lika poäng ger oavgjort. Chatten har ett eget fält: ett ord som skrivs där räknas inte som ett svar.

## Det här ska du kunna efter kapitlet

- Öppna en WebSocket-anslutning och följa meddelanden i webbläsarens utvecklarverktyg.
- Bygga en spelchatt med JSON-meddelanden och visa användartext som text, inte HTML.
- Rita ett speltillstånd med Canvas och ta emot svar med ett HTML-formulär.
- Förklara varför servern bestämmer vilka ballonger som är aktiva och vem som får poäng.
- Testa vanliga fel: två svar på samma ballong, ett sent svar och en frånkopplad spelare.

Du behöver kunna grunderna i JavaScript, funktioner, arrayer, DOM-händelser och formulär. För exemplen behöver du Node.js 22 eller senare, npm och en modern webbläsare.

## Läsordning

1. [WebSockets](websockets.md): skicka text till en server och få tillbaka ett eko.
2. [Chattapplikation](chat.md): låt två flikar skicka meddelanden till varandra. Samma chatt följer med in i spelet.
3. [Canvas och grafik](canvas.md): rita ballongerna och spela en lokal version.
4. [Objektorienterad programmering](oop.md): skilj på spelregler och ritning.
5. [Flerspelarspelet](multiplayer.md): ge servern ansvar för ord, poäng och tid.
6. [Praktiska övningar](ovningar.md): bygg och testa steg för steg.
7. [Teknisk intervju](teknisk-intervju.md): förklara beslut du har tagit i projektet.

## Starta kursprojektet

I kursbokens källrepo ligger [referensprojektet `examples/ordpop/`](https://github.com/Glimakra-Webbutvecklare/kursbok/tree/main/examples/ordpop). Du kan klona [kursbokens repo](https://github.com/Glimakra-Webbutvecklare/kursbok) eller hämta det som ZIP via GitHub. **Vill du prova spelet på bilden direkt?** Byt `npm run echo` mot `npm run game` nedan. Öppna sedan adressen i två flikar och gå med under varsitt namn. Börja med `npm run echo` om du vill följa kapitlet steg för steg.

Kör från repots rot:

```bash
cd examples/ordpop
npm ci
npm run echo
```

Öppna **`http://127.0.0.1:3000`**. Övningsservern är bunden till `127.0.0.1` och accepterar WebSocket-anslutningar från sin egen lokala webbsida via `127.0.0.1` eller `localhost` på samma port. Om port 3000 används kan du välja en annan med `PORT=3001 npm run echo` (i PowerShell: `$env:PORT = '3001'; npm run echo`). Följ i så fall adressen som skrivs ut i terminalen. Öppna inte HTML-filen direkt med `file://`. Stoppa servern med Ctrl+C innan du byter läge:

| Kommando | Milstolpe |
| --- | --- |
| `npm run echo` | En flik skickar text och får tillbaka samma text. |
| `npm run chat` | Två flikar går med och chattar. |
| `npm run local` | En flik spelar Ordpop utan WebSockets. |
| `npm run game` | Två flikar spelar och chattar i samma spelgränssnitt. |

Bokens kodutdrag visar de delar du ska förstå eller ändra. De är inte hela filer om inget annat sägs. Referensprojektet går att köra som det är, använda som gemensam startpunkt eller jämföra med när du bygger en egen lösning.
