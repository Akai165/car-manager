# Papo Manager

Applicazione cross-platform (**Web**, **iOS** e **Android**) sviluppata con **Expo (React Native + TypeScript)** per la gestione delle scadenze, dei tagliandi e della manutenzione di auto e furgoni, con autenticazione e sincronizzazione cloud tramite **Firebase**.

## Funzionalità principali

- **Autenticazione e Cloud Sync (Firebase)**:
  - Accesso con **Email e Password** (registrazione, login e recupero password) o tramite **Google Sign-In** (popup su Web, `expo-auth-session` su iOS e Android).
  - Sincronizzazione in tempo reale dei veicoli su **Cloud Firestore** isolati per singolo utente (`users/{uid}/vehicles`).
  - **Migrazione automatica**: al primo accesso, eventuali veicoli salvati in locale vengono caricati automaticamente nel cloud.
  - **Modalità locale (fallback)**: se Firebase non è configurato nel file `.env`, è possibile usare l'app in locale tramite `AsyncStorage` (incluso il caricamento di dati demo).
  - Pannello **Account e Cloud** nell'header per verificare lo stato della sincronizzazione ed effettuare il logout.
- **Gestione Veicoli (CRUD) e Scheda Dettaglio**:
  - **Scheda di dettaglio dedicata**: toccando un veicolo si apre una modale ottimizzata per mobile con tutte le informazioni leggibili e azioni rapide di modifica ed eliminazione.
  - **Targa** formattata automaticamente in maiuscolo e **Nickname opzionale** (se vuoto, usa automaticamente la targa).
  - **Scadenza revisione**: inserimento manuale (`GG/MM/AAAA` con formattazione assistita), tramite **selettore calendario** integrato o pulsanti rapidi (`+1 anno`, `+2 anni`, `Fine mese`).
  - **Assicurazione e Noleggio**: campi opzionali per **scadenza assicurazione** e **agenzia / società di noleggio**.
  - **Chilometri attuali e Gomme**: chilometraggio con **data di rilevamento** opzionale e **treno di gomme** (*Estive*, *Invernali*, *Quattro stagioni*, *M+S / Neve*).
  - **Ultimo tagliando e Note**: chilometraggio e data dell'ultimo tagliando, più un campo **note** libero per annotazioni sul veicolo.
- **Dashboard a semaforo**:
  - Contatori cliccabili per filtrare rapidamente: **Tutti**, **Urgenti** (scaduti, nel mese corrente o entro 30 giorni), **In arrivo** (31–60 giorni) e **Regolari** (> 60 giorni).
  - Countdown con giorni/mesi rimanenti e barra di avanzamento.
  - Ricerca istantanea per targa o nickname e ordinamento automatico per urgenza.
- **Notifiche automatiche (iOS e Android)**:
  - Programmazione automatica di una notifica locale alle **09:00 del 1° giorno del mese di scadenza** della revisione (oppure dopo 5 secondi dal salvataggio se il mese di scadenza è già in corso).
  - Aggiornamento o cancellazione automatica della notifica quando il veicolo viene modificato o eliminato.
  - Pulsante di test nell'header per verificare la ricezione delle notifiche sul dispositivo.

## Stack tecnologico

- [Expo SDK 58](https://expo.dev/) + React 19 + React Native 0.88 + TypeScript
- `react-native-web` per l'esecuzione su browser (configurazione web/standalone in `app.json`)
- **Firebase** (`firebase`: Authentication + Cloud Firestore) & Firebase Hosting
- `expo-auth-session` + `expo-web-browser` per Google Login su iOS/Android
- `expo-notifications` per le notifiche locali programmate su iOS e Android
- `@react-native-async-storage/async-storage` per persistenza locale e sessione Auth su mobile
- **EAS Build** (`eas.json`) per la compilazione di build native Android/iOS

## Struttura del progetto

```text
├── App.tsx                             # Root app, auth gate Firebase/locale e flotta
├── app.json                            # Configurazione Expo (iOS, Android, Web, EAS)
├── eas.json                            # Profili di build EAS (development, preview, production)
├── firebase.json                       # Configurazione Firebase Hosting (dist/) e Firestore
├── firestore.rules                     # Regole di sicurezza Firestore per utente
├── .env.example                        # Template variabili d'ambiente Firebase / OAuth
└── src/
    ├── components/
    │   ├── AuthScreen.tsx              # Schermata login, registrazione, reset e Google Sign-In
    │   ├── DashboardSummary.tsx        # Riepilogo KPI a semaforo e filtri
    │   ├── DatePickerModal.tsx         # Selettore calendario cross-platform
    │   ├── FleetSettingsModal.tsx      # Modale Account e stato sincronizzazione Cloud
    │   ├── VehicleCard.tsx             # Scheda veicolo con countdown e dettagli
    │   ├── VehicleDetailModal.tsx      # Modale dettaglio veicolo mobile-friendly
    │   └── VehicleFormModal.tsx        # Modale creazione/modifica veicolo
    ├── constants/
    │   └── theme.ts                    # Palette colori e temi urgenza
    ├── services/
    │   ├── authService.ts              # Autenticazione Email/Password e Google
    │   ├── firebase.ts                 # Inizializzazione Firebase App, Auth e Firestore
    │   ├── fleetService.ts             # CRUD real-time su Firestore e migrazione locale
    │   ├── notifications.ts            # Scheduling notifiche locali iOS/Android
    │   └── storage.ts                  # Persistenza AsyncStorage e dati demo
    ├── types/
    │   └── vehicle.ts                  # Tipi TypeScript e opzioni gomme
    └── utils/
        └── dateUtils.ts                # Calcolo countdown, date italiane e km
```

## Configurazione Firebase (opzionale per uso locale)

1. Copia il file `.env.example` in `.env`:
   ```bash
   cp .env.example .env
   ```
2. Inserisci i parametri della tua app Web dalla **Firebase Console**:
   - `EXPO_PUBLIC_FIREBASE_API_KEY`
   - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
   - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `EXPO_PUBLIC_FIREBASE_APP_ID`
3. *(Opzionale)* Per abilitare **Google Login su Android/iOS nativo**, compila anche:
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`
   - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`

## Avvio in locale

```bash
# Installa le dipendenze
npm install

# Avvia il server di sviluppo Expo (inquadra il QR code con Expo Go su iPhone/Android)
npx expo start

# Avvia direttamente la versione Web
npm run web
```

## Verifiche, Build e Deploy

```bash
# Controllo tipi TypeScript
npx tsc --noEmit

# Export bundle Web (genera la cartella dist/)
npm run build:web

# Deploy Web e regole Firestore su Firebase Hosting
firebase deploy

# Build APK Android di anteprima tramite EAS
eas build -p android --profile preview
```
