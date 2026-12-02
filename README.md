# Journaloversikt – Gruppe 21

Frontendprototype for APP2000, Arbeidskrav 2.
React, TypeScript og vanlig CSS. Ingen Vite, database eller backend-API.

## Start

1. Installer Node.js (20 eller nyere).
2. Pakk ut arkivet og åpne mappen Journaloversikt i VS Code.
3. Kjør i terminalen:

```bash
npm ci
npm start
```

På Windows kan du bruke `npm.cmd ci` og `npm.cmd start` hvis PowerShell blokkerer npm.
Åpne http://127.0.0.1:5173/ i nettleseren. La terminalen stå åpen.
Stopp serveren med Ctrl+C. `npm run build` kompilerer bare TypeScript.

## Demokontoer

Felles passord: **Demo123!**

- Lege: ingrid.solberg@demo.no
- Lege: marius.dahl@demo.no
- Lege: sara.nilsen@demo.no
- Pasient: emma.hansen@demo.no
- Administrator: admin@demo.no

Du kan også bruke demoknappene på innloggingssiden.
Datasettet opprettes automatisk med 3 leger og 15 pasienter ved første start.
Endringer lagres lokalt i nettleseren. Under Administrator → Demo kan du
tilbakestille **kun fiktive demodata**. Hvis du har brukt en eldre versjon,
kan du tilbakestille for å få de nye eksempelproblemene. Dette fjerner
tidligere lokale demoendringer.

## Slik demonstreres kravene

- Lege: dagens avtaler, søk på navn eller fødselsdato (YYYY-MM-DD eller DD.MM.YYYY),
  problemkort, synlige allergi-/smittevarsler og oppfølging av mulig tilbakefall.
- Lege: opprett problem også uten diagnosekode; skriv første SOAP-notat og legg
  til flere notater, legemidler, tiltak, prøvesvar, dokumenter og bilder.
- Retting av notat bevarer originalen, nye versjoner, forfatter og tidspunkt.
  Journaler og kliniske notater har ingen slettefunksjon.
- Pasient: eget journalinnhold i lesemodus; bestill eller avbestill time hos
  tildelt lege og få lokal bekreftelse. Meld fra om feil uten å endre journalen.
- Administrator: opprett, endre og deaktiver kontoer, registrer pasienter og
  tildel én lege. Deaktivering av lege fjerner tilgangen og fastlegetildelingen.
  Journalen beholdes. Kommende bestilte timer hos den tidligere legen avbestilles.
- Administrator: vanlig bruk av pasientregisteret viser ikke klinisk informasjon.
  Ved eksplisitt journalinnsyn må det oppgis en begrunnelse. Tilgangen loggføres
  og journalen vises i lesemodus. Lege og pasient sine journalåpninger loggføres også.
- Vedlegg: et fiktivt dokument og et illustrasjonsbilde følger med. Nye lokale
  vedlegg er begrenset til 1 MB per fil.

## Avgrensning

Dette er en frontendprototype for Arbeidskrav 2, med fiktive data.
Den demonstrerer rollene og arbeidsflytene, men har ikke reell autentisering,
serverbasert autorisasjon, sikker lagring, SQL eller e-post/SMS-varsling.
Alt er tilgjengelig i nettleserens lokale data. Ikke bruk ekte pasientopplysninger.
Sikre serverfunksjoner og PostgreSQL hører til Arbeidskrav 3.
Vanlig CSS brukes for å holde løsningen enkel;

## Kildekode

- App.tsx – innlogging, pasientliste og åpning av journal.
- Journal.tsx – problemer, kliniske oppføringer, notater og timeavtaler.
- Admin.tsx – brukerkontoer, pasientregister og tilgangslogg.
- data.ts – typer og fiktive data.
- main.tsx – starter React.
- style.css – design.
- server.mjs – lokal, statisk filserver.
