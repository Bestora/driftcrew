const entries = (text) =>
  text
    .trim()
    .split("\n")
    .map((line) => line.split("|"));
export const ships = entries(`
Rostlaube|Rustbucket|Defekter Antrieb, 90 CR, günstiger Umbau|Broken engine, 90 CR, cheap refits
Abfangjäger|Interceptor|Schnell, Laser +1, sechs Bauplätze|Fast, laser +1, six expansion cells
Forschungsschiff|Research vessel|Labor und Radarschub|Laboratory and radar boost
Frachter|Freighter|Frachtdeck, 160 CR, Schild leer|Cargo hold, 160 CR, empty shield
Geisterschiff|Ghost ship|Zwei Relikte, Hüllenverfall|Two relics, decaying hull`);
export const modes = entries(`
Kurzflug|Quick flight|4
Expedition|Expedition|10
Kampagne|Campaign|20
Endlos|Endless|∞
Hardcore|Hardcore|10
Tagesflug|Daily|10
Chaos|Chaos|6`);
export const modules = entries(`
Reaktor|Reactor|2×2 um ein Kernsystem · +4 Energie, Hitze|2×2 around a core system · +4 power, heat
MedBay|Medbay|Verletzte hier abliefern oder selbst heilen|Bring casualties here or heal yourself
Drohnen|Drones|Automatische Abwehr und Reparatur|Automatic defence and repairs
Garten|Garden|Sauerstoff und Nahrung|Oxygen and food
Teleporter|Teleporter|Zum Angriff beamen oder versetzen|Board or beam across the ship
Verwerter|Recycler|Schrott zu Hülle und Credits|Scrap into hull and credits
Labor|Lab|Ei erforschen, Funde untersuchen|Research eggs, analyse salvage
Quartier|Quarters|Zusätzlicher Helfer und Erholung|Extra helper and recovery
Frachtdeck|Cargo bay|+3 Plätze, Warenhandel|+3 slots, commodity trading
Tarnung|Cloak|Feindfeuer kurz umgehen|Evade incoming fire briefly
Singularität|Singularity|+5 Energie, Risiko für Risse|+5 power, breach risk
Schleuse|Airlock|Raum entlüften, gefährlich für Crew|Vent a room, hazardous for crew`);
export const zones = entries(`
Piraten|Pirates|Bestechen, kämpfen oder entern|Bribe, fight or board
Ionendunst|Ion mist|Radar auf 2 für freie Sicht|Set radar to 2 for visibility
Sternenwal|Star whale|Rettung gegen Nahrung|Rescue for food
Strahlung|Radiation|Außenräume verstrahlt|Outer rooms irradiated
Geisterstation|Derelict|Bergung mit Risiko|Risky salvage
Gravitationswelle|Gravity wave|Schwerelosigkeit und Kursdrift|Zero gravity and drift
Orbitalcasino|Orbital casino|Credits setzen|Bet credits
Eisring|Ice belt|Antrieb auf 3 zum Heizen|Set engines to 3 for heat
Brutnest|Hive|Aliens an Bord|Aliens aboard
Grenzposten|Checkpoint|Kontrolle und Schmuggel|Inspection and smuggling
Wurmloch|Wormhole|Sektor überspringen|Skip a sector
Elite|Elite|Starke Gegner, Relikt als Beute|Tough enemies, relic reward
Freihafen|Freeport|Geheimer Piratenmarkt|Secret pirate market`);
export const relics = entries(`
Magnet|Magnet|+2 Schrott pro Abschuss|+2 scrap per kill
Bordkatze|Ship cat|Zufälliger Bonus alle 20 s|Random buff every 20 s
Wackelakku|Wild battery|Doppelte Energie, Kurzschlüsse|Double power, short circuits
Spiegelpanzer|Mirror hull|Reflektiert Treffer|Reflects hits
Alien-DNA|Alien DNA|Heilt Hülle, kostet Nahrung|Heals hull, consumes food
Versicherung|Insurance|+15 CR für neue Defekte|+15 CR on breakdown
Zeitkristall|Time crystal|Kampf 5 s zurück, alle 90 s|Rewind combat 5 s every 90 s
Pizzaofen|Pizza oven|Pizza in Werkstatt für Tempo|Collect pizza at workshop for speed
Notreaktor|Backup core|Einmal überleben, dann Brand|Survive once, then fire
Gewerkschaft|Union|Doppelt schnelle NPCs für Lohn|Double speed NPCs for wages`);
export const bosses = entries(`
Schrottkönig|Scrap King|Stiehlt Module bis zum Sieg|Steals modules until defeated
Schwarmmutter|Swarm Mother|Setzt Brut an Bord|Spawns boarders
Zeitwächter|Time Keeper|Dreht den Kampf zurück|Rewinds combat
Leviathan|Leviathan|Verschluckt euch, Antrieb auf 4|Swallows you, set engines to 4
Doppelgänger|Doppelganger|Kopiert Waffen und Panzerung|Copies weapons and armour
Der Nullpunkt|The Null|Schaltet Systeme ab|Disables systems`);
export const classes = entries(`
Pilot|Pilot|Ausweichen · schneller Kurs, schwache Waffen|Dodge · fast helm, weak guns
Mechanik|Mechanic|Sofortreparatur · bessere Teile, langsamer|Instant repair · better parts, slower
Schütze|Gunner|Salve · mehr Schaden, langsamere Heilung|Volley · stronger shots, slower recovery
Energie|Engineer|Kühlen · +1 Energie, hitzeempfindlich|Cool · +1 power, heat sensitive
Schmuggler|Smuggler|Beute · Rabatt, Grenzrisiko|Loot · discount, checkpoint risk
Roboter|Robot|Aufladen · kein Sauerstoff, braucht Strom|Recharge · no oxygen, needs power
Alien|Alien|Lüftung · teleportiert, kälteempfindlich|Vents · teleport, cold sensitive
Forschung|Scientist|Scan · Glyphen lesen, wenig Leben|Scan · read glyphs, low health
Koch|Cook|Festmahl · mehr Essen, braucht Vorrat|Feast · extra food, needs supplies
Navigation|Navigator|Minen räumen · Durchblick, weniger Schaden|Sweep mines · keen sight, less damage`);
export const perks = entries(`
Sprint|Sprint|Tempo +30 %|Speed +30%
Panzeranzug|Armoured suit|Halber Schaden|Half injury
Präzision|Precision|Doppelter Schaden|Double damage
Genie|Genius|Halbe Abklingzeit|Half cooldown
Sammler|Salvager|Doppelte Teile|Double parts
Sanitäter|Medic|Heilung im Raum|Room healing`);
export const stories = entries(`
Ein Ei pulsiert im Wrack|An egg pulses in the wreck|Mitnehmen · 1 Platz|Take · 1 slot|Verkaufen +80 CR|Sell +80 CR|Zerstören|Destroy
Jemand versteckt sich an Bord|A fugitive hides on board|Schützen · Piratenpass|Protect · pirate pass|Ausliefern +150 CR|Hand over +150 CR
Piraten verlangen Zoll|Pirates demand tribute|Kämpfen|Fight|Bestechen −20 CR|Bribe −20 CR|Entern · Kern bergen, +40 CR|Board · extract core, +40 CR
Ein Wal im Netz|A whale in a net|Retten −2 Essen, Relikt|Rescue −2 food, relic|Weiterfliegen|Move on|Bergen +4 Schrott|Salvage +4 scrap
Verlassene Station|Derelict station|Andocken · Relikt bergen|Dock · recover relic|Ausschlachten +30 CR|Strip +30 CR
Alles auf Rot?|All on red?|Setzen ±20 CR|Bet ±20 CR|Passen|Pass
Grenzkontrolle|Border inspection|Kontrolle zulassen|Allow inspection|Schmuggeln ±50 CR|Smuggle ±50 CR
Das Wurmloch öffnen?|Open the wormhole?|Springen · Beute auslassen|Jump · skip loot|Kurs halten|Hold course
Die Mutter ruft|The mother calls|Zurückgeben · Relikt|Return · relic|Behalten · Angriff|Keep · attack
Relikt bergen|Claim a relic`);
stories.push(
  ...entries(`
Ein Notruf aus dem blinden Sektor. Wem gebt ihr den Schlüssel?|A distress call from the blind sector. Who gets the key?|Wacht · Schild voll|Watch · full shield|Bund · +3 Essen|Guild · +3 food|Freibeuter · +45 CR|Corsairs · +45 CR
Die Wacht findet leere Rettungskapseln. Das Log ist versiegelt.|The Watch finds empty escape pods. The log is sealed.|Log öffnen · Wacht +1, +3 Schrott|Open log · Watch +1, +3 scrap|Schweigen · Wacht −1, +80 CR|Stay silent · Watch −1, +80 CR
Der Bund empfängt Stimmen aus einer stillgelegten Mine.|The Guild hears voices inside an abandoned mine.|Schacht öffnen · Bund +1, +3 Schrott|Open shaft · Guild +1, +3 scrap|Position verkaufen · Bund −1, +80 CR|Sell position · Guild −1, +80 CR
Die Freibeuter finden den Sender in einem gestohlenen Frachter.|The Corsairs find the transmitter aboard a stolen freighter.|Frachtraum öffnen · Freibeuter +1, +3 Schrott|Open hold · Corsairs +1, +3 scrap|Schiff verkaufen · Freibeuter −1, +80 CR|Sell ship · Corsairs −1, +80 CR
Die Spur führt zu einer Kolonie ohne Sonnenlicht.|The trail leads to a sunless colony.|Leuchtfeuer setzen · Bund +1, +3 Essen|Light beacon · Guild +1, +3 food|Koordinaten handeln · Freibeuter +1, +65 CR|Trade coordinates · Corsairs +1, +65 CR
Euer Käufer wird vermisst. Sein Schiff treibt im Eis.|Your buyer is missing. Their ship drifts in the ice.|Notsignal senden · Bund +1, +3 Essen|Send beacon · Guild +1, +3 food|Wrack verkaufen · Freibeuter +1, +65 CR|Sell wreck · Corsairs +1, +65 CR
Das Leuchtfeuer lockt zwei Flotten an.|Two fleets answer the beacon.|Waffenruhe · Wacht +1, Schild voll|Truce · Watch +1, full shield|Hinterhalt · Freibeuter +1, Laser +1|Ambush · Corsairs +1, laser +1
Die Käufer blockieren das Sprungtor.|The buyers blockade the jump gate.|Durchflug aushandeln · Wacht +1, Schild voll|Negotiate passage · Watch +1, full shield|Blockade brechen · Freibeuter +1, Laser +1|Break through · Corsairs +1, laser +1
Die Waffenruhe hält. Eine Fähre steckt im Sperrgebiet fest.|The truce holds. A ferry is stranded in the exclusion zone.|Evakuieren · Bund +1, +4 Essen|Evacuate · Guild +1, +4 food|Grenze sichern · Wacht +1, +5 Schrott|Guard border · Watch +1, +5 scrap
Nach dem Gefecht ruft ein Lazarettschiff um Hilfe.|After the battle a hospital ship calls for help.|Patienten bergen · Bund +1, +4 Essen|Rescue patients · Guild +1, +4 food|Trümmer räumen · Wacht +1, +5 Schrott|Clear debris · Watch +1, +5 scrap
Die Geretteten kennen den Ursprung des Notrufs.|The survivors know the source of the distress call.|Zeugen schützen · Partner +1, Relikt|Protect witnesses · ally +1, relic|Daten verkaufen · Partner −1, +150 CR|Sell data · ally −1, +150 CR
Im Schrott liegt der erste Sender. Eure Partner fordern ihn zurück.|The original transmitter lies in the debris. Your allies want it back.|Zurückgeben · Partner +1, Relikt|Return it · ally +1, relic|Versteigern · Partner −1, +150 CR|Auction it · ally −1, +150 CR
Der Notruf war euer eigenes Echo aus der Zukunft.|The distress call was your own echo from the future.|Konvoi · Schild voll, Finale mit Eskorte|Convoy · full shield, escort in finale|Alleingang · Laser +2|Go alone · laser +2`),
);
