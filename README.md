# Driftcrew 🚀

[Spielen · Play](https://bestora.github.io/driftcrew/) · 1–8 · PC / Touch · DE / EN

Arbeitstitel für ein kooperatives Browser-Spiel. Ein Spieler öffnet die Seite als Host und teilt den Crew-Link. Alle sehen das Schiff im eigenen Browser. Der Host spielt mit und lässt seinen Tab geöffnet und im Vordergrund.

## So fliegt ihr

- **Am PC** mit WASD laufen und mit E die Konsole öffnen. Alternativ einen Raum auf der Karte anklicken oder die Tasten 1 bis 5 benutzen. Über „Handy“ koppelt ihr ein zweites Gerät für die Aufgaben.
- **Auf der Couch** am Fernseher „Nur TV“ wählen. Alle scannen den gemeinsamen QR-Code neben „Link kopieren“, geben einen Namen ein und wählen ihre Figur. Antippen eines Raums bewegt die Figur dorthin. Die Aktionstaste öffnet die Aufgabe.
- **An Bord** am Steuer Schub programmieren, mit dem Laser Asteroiden abschießen und den Schild laden. Im Antrieb gibt es einen zeitweisen Geschwindigkeitsbonus, in der Werkstatt repariert ihr die Hülle. Defekte direkt im betroffenen Raum beheben.
- **Charaktere** erhalten pro abgeschlossener Aufgabe einen Erfahrungspunkt. Alle vier Punkte steigt die gewählte Fähigkeit bis Level 5. Skins und Accessoires sind kosmetisch.
- **Reise** durch fünf Sektoren mit zufälligen Ereignissen. Der Crew-Auftrag pro Sektor bringt 30 Credits, ein gelöstes Ereignis 15. Zwischen den Etappen wählt ihr eine Route, könnt gegebenenfalls handeln und dockt eines von drei Modulen an. Die erste Auswahl gilt für alle. Ein neuer Versuch setzt die Fähigkeiten und die gemeinsame Kasse zurück.

## How to play

One player opens the page, copies the crew link and keeps the host tab active. Switch languages in the header.

- **PC** – Use WASD to move, E to interact, or click a room or press 1–5 to walk there. Pair a phone with the Phone button to do tasks on a second device.
- **Couch co-op** – Select TV only. Scan the shared QR code next to Copy link on each phone. Pick a character, tap a room and use the action button to work there.
- **Stations** – Plot the course at the helm, shoot incoming asteroids, charge shields, boost the engine and restore hull points in the workshop. Fix damaged rooms on site.
- **Progression** – Completing tasks upgrades your role every four points up to level 5. Accessories and skins are cosmetic.
- **Voyage** – Survive five sectors, resolve events and earn credits through crew quests. Choose a route, shop at trading hubs or roaming merchants, then attach one of three modules. The first selection counts. A new run resets skills and the shared wallet.

## Entwicklung / Development

Node.js 22+, für den Internetzugriff zusätzlich cloudflared im PATH oder die Umgebungsvariable CLOUDFLARED mit dem Pfad zur ausführbaren Datei.

```sh
npm ci
npm test
npm start       # lokal
npm run online  # temporärer Cloudflare-Tunnel
```

Den im Terminal als „Brücke“ ausgegebenen Link nur auf dem Host öffnen. Erst wenn der Tunnel steht, „Link kopieren“ im Spiel verwenden. Alle mit dem Crew-Link können mitspielen. Strg+C beendet den Server und den Tunnel.

Changes under public/ boot a candidate in a hidden frame on each connected dev client. Failed imports or startup errors leave the current game running. Updates wait for the current puzzle or QR dialog to close, then copy the latest state before switching. The host tab also keeps the game in sessionStorage. Changes to the dev shell (boot.js and live.js) require a tab refresh. Restart after editing dev.js. Each restart creates new links. The tunnel exposes the browser build and game socket only.

## GitHub Pages

Set Pages to GitHub Actions. Pushes to main run the rules tests and publish public/. On Pages, the host browser exchanges encrypted messages through third-party MQTT and Nostr relays. Availability depends on these services and network filters. Share links only with trusted players. Pages and local development use separate rooms.

## Credits

The network transport in public/lib is adapted from [Trapsody](https://github.com/Bestora/trapsody) by Bestora under MIT. See the included licenses for uqr, noble-secp256k1, Barlow Condensed, Space Grotesk and Space Mono.
