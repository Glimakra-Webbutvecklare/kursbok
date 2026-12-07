# Flerspelarspel: en gemensam Ordpop-match

I den lokala övningen bestämde webbläsaren om ett ord var rätt. Med två spelare skulle båda webbläsarna kunna tycka att de hann först. Därför gör vi servern **auktoritativ**: den bestämmer vilka ord som är aktiva, hur mycket de är värda, hur mycket tid som återstår och vem som får poängen. Klienterna skickar sina svar och visar serverns beslut.

## 1. Återanvänd chatten och vänta på motståndaren

Kör `npm run game` och öppna `http://127.0.0.1:3000`. Gå med i den första fliken. Du ska kunna chatta, men ännu inte skicka ordsvar. Gå med i en andra flik. Först då ska båda se tre ballonger och en nedräkning. Testa att skicka meddelanden i chatten medan ni spelar.

Chatten använder precis samma `join`, `chat` och `presence` som tidigare. Det nya är att servern bara släpper in två spelare och skickar ett gemensamt speltillstånd till dem. Matchen kan vara i tre faser:

| Fas | Ordsvar | Chatt |
| --- | --- | --- |
| `waiting` – väntar på en andra spelare | Av | På |
| `running` – matchen pågår | På | På |
| `finished` – resultat visas | Av | På |

```mermaid
flowchart TD
    W[Väntar] -->|Den andra spelaren går med| R[Matchen pågår]
    R -->|Tiden är ute eller alla ord är tagna| F[Resultat visas]
    R -->|En spelare lämnar| W
    F -->|En spelare lämnar| W
```

Det är **servern** som byter fas. Klienterna aktiverar eller stänger av svarsfältet när de får den nya fasen i ett `state`-meddelande.

## 2. Låt klienten skicka ett ord, inte en poäng

Klienten skickar exempelvis `{ "type": "guess", "word": "sol" }`. Servern använder spelarens ID från anslutningen och slår upp ordets poäng i sitt eget tillstånd. Den ignorerar extra fält som påstår att svaret är värt fler poäng. Ord jämförs utan hänsyn till stora och små bokstäver. Omgivande blanksteg tas bort, och Unicode normaliseras så att till exempel två sätt att skriva tecknet `å` jämförs lika. Däremot är `a` och `å` olika bokstäver.

```mermaid
sequenceDiagram
    participant A as Flik A
    participant S as Server
    participant B as Flik B
    A->>S: guess: sol
    S->>S: Hitta ballongen, ta bort den och ge A poäng
    S-->>A: guess_result: correct
    S-->>A: state: nya ord och poäng
    S-->>B: state: nya ord och poäng
    B->>S: guess: sol
    S-->>B: guess_result: wrong
```

Servern hinner behandla ett svar i taget. I `round.js` finns inget `await` mellan att hitta ballongen, ta bort den och ge poängen. Nästa hanterare hittar därför inte samma ord. Orden återanvänds inte under rundan, så ett sent andra svar kan inte råka träffa en ny ballong med samma ord. Testa i två flikar. **Först** betyder först fram till servern; två olika nätverksfördröjningar kan göra att den som tryckte först inte får poängen.

## 3. Skicka en hel ögonblicksbild till klienterna

Efter en ändring skickar servern `state` med `phase`, `endsAt`, `players` och `balloons`. För tre ballonger och två spelare är en hel ögonblicksbild enkel att förstå. Klienten ersätter sin vy med uppgifterna i meddelandet i stället för att själv försöka räkna ut vilken poäng som ändrades. `guess_result` skickas separat bara till den som gissade. Ett felaktigt ord ändrar inte spelplanen och behöver normalt inte skickas till den andra spelaren.

```js
// Utdrag ur server.js.
function publishState() {
  broadcast({ type: 'state', ...round.state });
}
```

Öppna nätverkspanelen i den ena fliken. När den andra gissar rätt ska du se ett `state`-meddelande och den nya spelplanen, men inget `guess_result`.

## 4. Avsluta och hantera frånkoppling

Servern sätter en sluttid när rundan startar. Klienterna visar en ungefärlig nedräkning från den tiden. Servern kontrollerar sluttiden **även när ett svar kommer in**: ett försenat timeranrop får inte göra ett sent svar giltigt. När servern avslutar matchen stängs svarsfältet av, resultatet visas och chatten fortsätter fungera. Matchen kan också avslutas tidigt om alla ord har tagits.

Om någon stänger sin flik får den andra ett chattmeddelande. Spelplanen går tillbaka till vänteläge och en ny runda startar från noll när en andra spelare går med igen. Ingen historik sparas på servern, och klienten återansluter inte automatiskt. För att spela igen i grundversionen kan en av spelarna ladda om och gå med på nytt.

**Nästa steg:** [Prova projektets viktigaste testfall](ovningar.md).
