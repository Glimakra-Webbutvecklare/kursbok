# Teknisk intervju: förklara Ordpop

Utgå från det spel du har byggt. Öppna vid behov två flikar och visa vad som händer. Försök svara med egna ord innan du läser stödet.

## 1. Varför använder ni WebSockets?

**Stöd:** När någon tar en ballong måste servern kunna uppdatera båda flikarna, även den som inte just har skickat något. Varje flik kan både skicka och ta emot meddelanden över sin öppna WebSocket-anslutning. Med vanlig HTTP skulle den andra fliken behöva skicka en ny förfrågan för att få den ändrade spelplanen.

**Följdfråga:** Betyder HTTP att en ny nätverksanslutning alltid skapas för varje förfrågan? Nej, HTTP kan återanvända anslutningar. Skillnaden här gäller hur meddelanden initieras.

## 2. Varför skickar klienten inte den nya poängen?

**Stöd:** Servern känner redan till poängvärdet och spelarens identitet. Om klienten skickar `sol` kontrollerar servern att `sol` finns kvar och lägger till den poäng som servern själv har tilldelat ordet. Klienten visar sedan resultatet.

**Följdfråga:** Hur vet servern vem som skrev i chatten? Den hämtar spelarens visningsnamn från uppgifterna om anslutningen.

## 3. Vad händer om båda skickar samma ord nästan samtidigt?

**Stöd:** Första giltiga svaret som behandlas hittar ballongen, tar bort den och ger poäng. Nästa svar hittar inte ordet. Tiden när någon tryckte på Enter avgör inte säkert ordningen på servern. Visa hur du kontrollerar att den sammanlagda poängen bara går upp en gång.

## 4. Varför finns både Canvas och HTML?

**Stöd:** Canvas ritar ballongerna. HTML hanterar formulären och visar ord, poäng och status utan att förlita sig på grafiken. Fasta ballonger behöver bara ritas om när tillståndet ändras. En poppanimation kan däremot använda bildrutor utan att ändra spelreglerna.

## 5. Vad händer efter slutsignalen eller när en spelare lämnar?

**Stöd:** Servern kontrollerar sluttiden innan den godkänner ett svar. När matchen är slut visas resultatet, och chatten är fortsatt aktiv. När en spelare lämnar får den andra ett besked och spelplanen återgår till vänteläget. Ingen återanslutning sker automatiskt i grundversionen.

## 6. Hur hanterar du en felaktig chattinmatning?

**Stöd:** Servern kontrollerar att JSON går att läsa, att typen är känd och att texten har rimlig längd. Klienten visar användartext med `textContent`, inte med `innerHTML`. Ett avvisat meddelande ska inte göra att nästa giltiga meddelande slutar komma fram.

## Avslutande demonstration

Visa ett rätt svar i `npm run game` medan någon tittar:

1. Öppna **Network → WS** i båda flikarnas utvecklarverktyg innan du laddar spelet. Gå med i båda, välj anslutningen `/ws` och öppna **Messages**.
2. Säg vad du förväntar dig att se i respektive flik. Skriv sedan ett aktivt ord i flik A:s svarsfält.
3. Peka ut utgående `guess` och inkommande `guess_result` och `state` i flik A. I flik B kommer bara `state` för det svaret. Visa att den nya poängen och spelplanen stämmer överens i båda flikarna och att bara A får återkopplingen **Rätt! Du fick poäng.**

Förklara varför meddelandena har olika mottagare: `guess_result` är personlig återkoppling, medan `state` beskriver det båda behöver se. Vad skulle du förvänta dig i flik B om A i stället skickade ett ord som inte finns på spelplanen mitt under matchen?
