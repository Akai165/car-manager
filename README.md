# Revisione Flotta — Car Manager

Applicazione cross-platform (**Web**, **iOS** e **Android**) sviluppata con **Expo (React Native + TypeScript)** per la gestione delle scadenze e della manutenzione di auto e furgoni aziendali.

## Funzionalità principali

- **Gestione Veicoli (CRUD)**: aggiungi, modifica ed elimina veicoli aziendali.
  - **Targa** formattata automaticamente in maiuscolo.
  - **Nickname opzionale**: se lasciato vuoto, viene impostato automaticamente uguale alla targa.
  - **Scadenza revisione**: inserimento sia manuale (`GG/MM/AAAA` con formattazione assistita) sia tramite **selettore calendario** integrato e pulsanti rapidi (`+1 anno`, `+2 anni`, `Fine mese`).
  - **Chilometri attuali** e **Treno di gomme** (menù a tendina: *Estive*, *Invernali*, *Quattro stagioni*, *M+S / Neve*).
  - **Ultimo tagliando**: registrazione di chilometraggio e data opzionale visibili direttamente nella scheda principale.
- **Dashboard a semaforo**:
  - Contatori cliccabili per filtrare rapidamente: **Tutti**, **Urgenti** (scaduti, nel mese corrente o entro 30 giorni), **In arrivo** (31–60 giorni) e **Regolari** (> 60 giorni).
  - Countdown chiaro con giorni/mesi rimanenti e barra di avanzamento.
  - Ricerca istantanea per targa o nickname e ordinamento automatico per urgenza.
- **Notifiche automatiche (iOS e Android)**:
  - Programmazione automatica di una notifica locale alle **09:00 del 1° giorno del mese di scadenza** della revisione.
  - Aggiornamento o cancellazione automatica della notifica quando il veicolo viene modificato o eliminato.
  - Pulsante di test nell'header per verificare la ricezione delle notifiche sul dispositivo.

## Stack tecnologico

- [Expo SDK 58](https://expo.dev/) + React Native + TypeScript
- `react-native-web` per l'esecuzione su browser
- `expo-notifications` per le notifiche locali programmate su iOS e Android
- `@react-native-async-storage/async-storage` per la persistenza locale

## Struttura del progetto

```text
├── App.tsx                             # Schermata principale e stato flotta
├── app.json                            # Configurazione Expo (iOS, Android, Web)
└── src/
    ├── components/
    │   ├── DashboardSummary.tsx        # Riepilogo KPI a semaforo e filtri
    │   ├── DatePickerModal.tsx         # Selettore calendario cross-platform
    │   ├── VehicleCard.tsx             # Scheda veicolo con countdown e dettagli
    │   └── VehicleFormModal.tsx        # Modale creazione/modifica veicolo
    ├── constants/
    │   └── theme.ts                    # Palette colori e temi urgenza
    ├── services/
    │   ├── notifications.ts            # Scheduling notifiche inizio mese
    │   └── storage.ts                  # Persistenza AsyncStorage e dati demo
    ├── types/
    │   └── vehicle.ts                  # Tipi TypeScript e opzioni gomme
    └── utils/
        └── dateUtils.ts                # Calcolo countdown, date italiane e km
```

## Avvio in locale

```bash
# Installa le dipendenze
npm install

# Avvia il server di sviluppo Expo (inquadra il QR code con Expo Go su iPhone/Android)
npx expo start

# Avvia direttamente la versione Web
npm run web
```

## Verifiche

```bash
# Controllo tipi TypeScript
npx tsc --noEmit

# Export bundle Web
npx expo export --platform web
```
