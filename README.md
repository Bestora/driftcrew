# Driftcrew 🚀

[Spielen · Play](https://bestora.github.io/driftcrew/) · 1–8 · PC / Touch · DE / EN

Arbeitstitel für ein kooperatives Browser-Spiel. Ein Spieler öffnet die Seite als Host und teilt den Crew-Link. Alle sehen das Schiff im eigenen Browser. Der Host spielt mit und lässt seinen Tab geöffnet und im Vordergrund.

## So fliegt ihr

- **1 · Steuer** – Pfeilfolge eingeben. Damit legt ihr den nächsten Streckenabschnitt fest. Der Pfeil beim Kurs zeigt das bereits programmierte Ziel.
- **2 · Laser** – Bei Asteroiden drei Ziele anklicken. Ohne Ziel verfällt die Salve.
- **3 · Schild** – Leertaste drücken, wenn der Zeiger im grünen Feld steht.
- **Reparaturen** – Durchschläge beschädigen die Hülle und legen ein zufälliges Bauteil lahm. Auf die rote Meldung klicken und die Pfeile nachspielen. Das stellt die Funktion und bis zu zehn Punkte Hülle wieder her.
- **Werft** – Nach jedem der ersten vier Sektoren ein Modul wählen und an einem Plus andocken. Die erste Platzierung gilt für alle. Schafft fünf Sektoren, bevor die Hülle auf null sinkt.

## How to play

One player opens the page, copies the crew link and keeps the host tab active. Everyone can play on their own computer. Switch languages in the header.

- **1 · Helm** – Type the arrow pattern to queue travel. The course arrow shows the queued destination.
- **2 · Laser** – Click three targets while an asteroid is incoming.
- **3 · Shield** – Press Space when the marker is green.
- **Repairs** – Hits that penetrate the shield disable a random part. Click the red warning and enter the arrows to restore the part and up to ten hull points.
- **Shipyard** – Pick an upgrade and click a plus to attach it. First placement counts. Survive five sectors.

## Entwicklung / Development

Node.js 22+, für den Internetzugriff zusätzlich cloudflared im PATH oder die Umgebungsvariable CLOUDFLARED mit dem Pfad zur ausführbaren Datei.

```sh
npm ci
npm test
npm start       # lokal
npm run online  # temporärer Cloudflare-Tunnel
```

Den im Terminal als „Brücke“ ausgegebenen Link nur auf dem Host öffnen. Erst wenn der Tunnel steht, „Link kopieren“ im Spiel verwenden. Alle mit dem Crew-Link können mitspielen. Strg+C beendet den Server und den Tunnel.

Changes under public/ reload connected dev clients. The host tab keeps the game in sessionStorage. Unfinished input sequences reset. Restart after editing dev.js. Each restart creates new links. The tunnel exposes the browser build and game socket only.

## GitHub Pages

Set Pages to GitHub Actions. Pushes to main run the rules tests and publish public/. On Pages, the host browser exchanges encrypted messages through third-party MQTT and Nostr relays. Availability depends on these services and network filters. Share links only with trusted players. Pages and local development use separate rooms.

## Credits

The network transport in public/lib is adapted from [Trapsody](https://github.com/Bestora/trapsody) by Bestora under MIT. See the included licenses for uqr, noble-secp256k1, Barlow Condensed, Space Grotesk and Space Mono.
