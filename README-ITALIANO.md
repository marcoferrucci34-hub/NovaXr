# NovaXR – Cardboard stereo + WebXR Hand Tracking

Questa versione implementa:
- Modalità Cardboard con rendering stereoscopico side-by-side (vista sinistra e destra).
- Orientamento del telefono tramite DeviceOrientation, quando il browser concede i sensori.
- Modalità WebXR immersive-vr con richiesta della feature opzionale `hand-tracking`.
- Lettura delle 25 articolazioni per mano tramite WebXR `XRHand` / `getJointPose`, se il runtime le espone, e visualizzazione dei punti delle dita.
- Scena 3D Three.js.

## Avvio
1. Installa Node.js LTS sul computer.
2. Estrai lo ZIP.
3. Apri un terminale nella cartella del progetto.
4. Esegui `npm install`
5. Esegui `npm run dev` per testare oppure `npm run build` per creare `dist/`.

Per usare i sensori e WebXR pubblica la build su un sito HTTPS.

## Limiti tecnici importanti
- Cardboard qui ha due viste stereoscopiche affiancate e orientamento tramite sensori. La distorsione ottica radiale specifica delle lenti Cardboard e la calibrazione del profilo visore non sono ancora incluse; per un'esperienza ottica corretta serve aggiungere un profilo Cardboard/distortion shader e calibrazione.
- Il rilevamento mani è implementato con API WebXR, ma funziona solo su visori/browser/runtime che supportano davvero `hand-tracking`. Un telefono inserito in un Cardboard tradizionale non può rilevare le mani da solo.
- WebXR immersive-vr non è garantito in un normale browser Android o dentro un wrapper WebView. Serve un dispositivo/browser compatibile e contesto HTTPS.
- Il progetto è una base tecnica da testare, non una release pronta per la distribuzione pubblica.

## Menu NovaXR Spatial Home
La schermata iniziale è stata aggiornata con un'interfaccia a tre pannelli sospesi ispirata all'immagine fornita: libreria a sinistra, contenuti in primo piano al centro, applicazioni e modalità VR a destra, più dock inferiore. I nomi e le etichette sono stati adattati a NovaXR. I pulsanti principali avviano le modalità Cardboard/WebXR; alcune voci di app sono dimostrative e mostrano un messaggio di stato.
