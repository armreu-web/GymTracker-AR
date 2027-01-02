# GymTracker

Einfacher Gym-Tracker fürs iPhone als Web-App (PWA). Handy liegt neben dem Gerät, große Zahlen, ein Tipp pro Satz.

**App:** https://armreu-web.github.io/GymTracker-AR/

## Aufs iPhone holen
1. Link in **Safari** öffnen.
2. Teilen-Symbol → **Zum Home-Bildschirm**.
3. Ab jetzt vom Home-Bildschirm starten. Funktioniert danach auch ohne Netz.

## Was das MVP kann
- Zwei feste Pläne im Wechsel (A Kreuzheben, B Beinpresse, aus der Strava-Historie vorbefüllt), weitere Pläne archivierbar
- Startscreen schlägt den Plan vor, der am längsten her ist
- Satz mit einem Tipp bestätigen, Vorgabe = Ziel-Wdh. + Gewicht vom letzten Mal
- Stepper für Gewicht (Schritt pro Übung, Standard 2,5 kg) und Wdh., gedrückt halten = schnell
- Zeit-Übungen (Seitstütz, Cardio) mit Stoppuhr
- Pause startet automatisch (Standard 1:00, pro Übung einstellbar), Ton am Ende, +30 s / −15 s / Weiter
- Kreuzheben-Obergrenze (Start 50 kg): App schlägt nie mehr vor und lässt nicht höher stellen
- Überspringen, Satz anhängen, Übung tauschen oder hinzufügen, Rückgängig für 5 s
- Beim letzten Satz einer Übung steht unten schon die nächste Übung mit Gewicht
- Einarmige/einbeinige Übungen: Sätze gelten je Seite und werden im Training verdoppelt (links, rechts, …), nach links nur 10 s Wechselpause; pro Übung umstellbar unter Pläne → Übung
- Bildschirm bleibt an (Wake Lock), Stand übersteht Sperren und Neuladen
- Sicherung als Datei

## Workout-Generator (ab 0.5)
- Startscreen schlägt ein Training vor: der Schwerpunkt, der am längsten her ist (Rücken, Beine & Hüfte, Stabilität & Rumpf, Ganzkörper; feste Pläne zählen als Ganzkörper)
- 7 Übungen à 3 Sätze plus 10 min Cardio, dann 2 Rumpfübungen und 3 Dehnübungen passend zum Schwerpunkt als Vorschlag im Abschlussblock; Rücken- und Beintag haben je einen Drück-Slot
- Bodenübungen auf der Matte (Deadbug, Seitstütz, Crunches, Hüftheben, Dehnen im Liegen/Knien) stehen gesammelt am Ende, Dehnen im Stehen ganz zum Schluss
- Mindestens eine Abs-Übung aus dem BWS-Abs-Workout pro Workout (Kabel-Crunch, Beinheben, Hollow Body Hold, Seitstütz Thread the Needle); zählt nicht gegen das Limit für neue Übungen
- Bis zu 3 neue Übungen pro Workout mit kurzer Anleitung, Startgewicht bewusst leicht
- Annehmen, einzelne Übung tauschen oder weglassen, neu würfeln oder anderen Schwerpunkt wählen
- Gewicht: wie letztes Mal, +1 Schritt wenn alle Ziel-Wdh. geschafft; Kreuzheben max. +2,5 kg und nie über die Obergrenze
- Wdh.-Bereich bewusst 10–15 bei etwas leichterem Gewicht und 1 min Pause (Armins Wahl, nicht die schwereren 6–8 der BWS-Vorlage); Ausnahme Negativ-Klimmzüge
- Nie Übungen mit hoher Last auf dem unteren Rücken (Kreuzheben ist die bewusste Ausnahme)
- Geräte lassen sich unter ⚙︎ ausschließen; dort lässt sich der Generator auch abschalten (dann wie bisher Plan-Rotation)
- Regeln und Übungskatalog: `generator.js`
- Pläne A/B (0.7.0) mit den BWS-Vorlagen abgeglichen: Seitstütz 4 × 30 s; A bekommt Hollow Body Hold, B Beinheben liegend (nur, wo die Werte noch den Startdaten entsprachen)

## Supersätze (ab 0.8)
- Generator bildet bis zu 3 Paare aus Geräte-/Steh-Übungen, die abwechselnd laufen: A → 20 s Wechsel → B → 75 s Pause → A …
- Paarungsregeln: verschiedene Regionen (Zug + Druck am liebsten, sonst Beine + Oberkörper, Rumpf im Stehen wie Pallof dazu), bevorzugt an einer Station (beide Kabelzug oder beide Kurzhanteln)
- Nie im Paar: Kreuzheben, zwei Übungen mit LWS-Last, zwei feste Maschinen (inkl. Multipresse, ab 0.9.1), Matte, Cardio, Dehnen, zweimal Hängen an der Stange; einzelne Ausnahmen in `NOPAIR` (generator.js)
- Im Training: Zeile „⇄ Supersatz 1 · A“, „Danach“ zeigt die Partnerübung; Gerät besetzt → „Besetzt?“ (ab 0.10) oder ☰ → „Supersatz trennen“
- Schalter unter ⚙︎ → Workout-Generator → Supersätze (Standard an); feste Pläne bleiben unverändert
- Grundlage: Zhang/Weakley 2025 (Sports Medicine), Meta-Analyse: ~1/3 kürzer, gleiches Volumen, gleiche Kraft und Hypertrophie, fühlt sich härter an

## Heimtraining (ab 0.9)
- Eigener Plan „Zuhause · Körpergewicht & Band“ für Tage ohne Studio, auf dem Startscreen unter „Kein Studio heute?“
- Nur Körpergewicht, Stuhl, Matte und Widerstandsbänder, alles LWS-schonend (kein Vorbeugen unter Last); ca. 45 min
- Ablauf: 5 min Aufwärmen, 3 Supersätze (Rudern Band + Liegestütz erhöht, Kniebeuge zum Stuhl + Pull-Apart, Ausfallschritt rückwärts + Pallof Press), Matte (Hüftheben, Deadbug mit Band, Seitstütz), 2 Dehnübungen
- Neuer Übungstyp „Band“: geloggt wird Bandstärke (Extra leicht … Extra stark) × Wdh. statt kg, vorgeschlagen wird das Band vom letzten Mal; Strava bekommt nur die Wdh.
- Körpergewicht-Übungen zuhause zeigen nur Wdh. (kein Zusatzgewicht); „So geht's“ ist bei Heimübungen immer aufklappbar
- Läuft nicht in der Studio-Rotation mit und verschiebt den Generator-Schwerpunkt nicht, zählt aber für „3 Einheiten pro Woche“
- Heimübungen tauchen nie im Generator auf; Liegestütz und Kniebeuge haben (noch) keinen Strava-Typ und landen nur in der Beschreibung

## Gerät besetzt (ab 0.10)
- Unter dem Übungsnamen steht „Besetzt? Später oder ersetzen“, ein Tipp öffnet drei große Knöpfe:
  - **Später machen:** Übung rutscht ans Ende ihres Blocks (Geräte vor Matte vor Dehnen), weiter geht's mit der nächsten offenen
  - **Ersetzen:** bis zu 4 Alternativen mit gleichem Bewegungsmuster aus dem Katalog (bekannte zuerst, mit letzten Werten), darunter „Alle Übungen“
  - **Überspringen:** wie bisher
- Supersatz: „Später“ trennt das Paar, der Partner läuft allein weiter. Beim Ersetzen bleibt das Paar nur, wenn der Ersatz die Paarungsregeln erfüllt (z. B. keine zwei Maschinen), sonst wird getrennt
- Schon erledigte Sätze bleiben beim Ersetzen erhalten, der Ersatz kommt als eigene Übung dahinter
- Jede Aktion lässt sich 5 s lang rückgängig machen; im ☰-Menü gibt's dieselben Aktionen

## Dehnen als Abschlussblock (ab 0.10.1)
- Alle Dehnübungen eines Plans oder Vorschlags werden im Training zu **einem** Block „Dehnen zum Abschluss“ ganz am Ende zusammengefasst, auch in festen Plänen (z. B. Zuhause)
- Keine Einzeluhr, keine Sätze, keine Pausen: die Übungen stehen nur als Gedächtnisstütze drin (mit aufklappbarem „So geht's“), ein Tipp auf „✓ Fertig“ schließt ab. Die Trainingsuhr oben läuft weiter
- Vor und nach dem Block gibt's keine Pausen-Uhr
- Strava: keine Sätze, nur eine Zeile „Dehnen (locker): …“ in der Beschreibung; die Zeit steckt in der Gesamtdauer. Zählt nicht bei Sätzen und kg
- Dauer-Schätzung: pauschal 5 min für den Block

## Spinning (ab 0.11)

- Zwei feste Einheiten auf dem Startscreen: **45 min** (Tempo, Berg, Intervalle, Sprint) und **60 min** (mehr Grundlage, mehr Intervalle), Abläufe in `spin.js`
- Jede Phase zeigt groß: Sitzen/Stehen, Trittfrequenz (RPM), Ziel-HF-Zone mit bpm, Widerstand (grobe Skala 1–10), Restzeit, Hinweis und die nächste Phase
- Ton über Kopfhörer: 3 Ticks vor jedem Wechsel, dann Startton (dreifach vor Stehphasen); Pause, Phase vor/zurück
- HF-Zonen aus Strava vorbelegt, in ⚙︎ → Spinning änderbar; die App misst keinen Puls, der kommt von der Uhr
- Pro Einheit ein Spotify-Playlist-Link (änderbar in ⚙︎)
- Kein Strava-Upload: die Forerunner zeichnet „Indoor-Rad“ auf, sonst gäbe es die Fahrt doppelt. Fahrten zählen für das Wochenziel (3 Einheiten)

## Noch nicht drin
Puls (siehe Spezifikation).

## Technik
Statisches HTML/CSS/JS ohne Build-Schritt (`generator.js` = Katalog + Regeln), Daten im `localStorage` des Geräts, Service Worker für Offline. Neue Version ausrollen: `VERSION` in `app.js` und `CACHE` in `sw.js` hochzählen.

## Haltung (ab 0.12)

- 5. Schwerpunkt im Generator, **nur auf Auswahl** über den Chip „Haltung“; die automatische Rotation bleibt bei den 4 bisherigen Schwerpunkten
- Ziel: oberer Rücken zwischen den Schulterblättern, Außenrotation, Brustwirbelsäule. Leicht, 12–15 Wdh., langsam, oben 2 s halten. Kein Drück-Slot
- Slots: Rudern (mind. 12 Wdh.) → Face Pull/Pull-Apart (mind. 15 Wdh.) → Reverse Butterfly oder Reverse Fly auf der Schrägbank → Außenrotation am Kabel → Wandengel, dann die 2 Rumpf-Slots wie immer (neu im Katalog: Bird Dog)
- Dehnen: Brust, Hüftbeuger, Open Book (BWS-Rotation in Seitenlage)
- Alles LWS-arm, beim ersten Mal sind genau 3 Übungen neu. Strava-Typen: MACHINE_REAR_DELT_REVERSE_FLY, INCLINE_REVERSE_FLY, FORTY_FIVE_DEGREE_CABLE_EXTERNAL_ROTATION, WALL_SLIDE, BIRD_DOG

## Lückenfüller (ab 0.13)

- 6. Schwerpunkt im Generator, **nur auf Auswahl** über den Chip „Lückenfüller“, zählt nicht in der Rotation
- Grundlage: Auswertung der Trainings vom 15.11. bis 30.12.2026. Am wenigsten trainiert: Waden, seitliche Schulter, Hüft-Abduktoren, Trizeps (nie direkt). Die Auswahl ist fest hinterlegt und wird nicht laufend neu berechnet
- Slots: Waden → Seitheben → Trizeps am Kabel → Seitgang mit Band (Tausch: Abduktorenmaschine) → Farmer's Walk, dann die 2 Rumpf-Slots wie immer
- Farmer's Walk immer beidhändig (weniger LWS-Last als einseitiges Tragen), Start 12,5 kg je Hand, Obergrenze 20 kg je Hand (änderbar), nie im Supersatz
- Strava-Typen: CABLE_TRICEPS_PUSHDOWN, CABLE_SINGLE_ARM_TRICEPS_PUSHDOWN, LATERAL_WALKS_WITH_BAND_AT_ANKLES, MACHINE_HIP_ABDUCTION, FARMERS_WALK

## Abwechslung aus Fitness+ (ab 0.14)

- 10 neue Übungen im Katalog, der Generator streut sie in die passenden Schwerpunkte ein (weiter max. 3 neue pro Workout):
  - Sumo-Kreuzheben Kugelhantel: Beine & Hüfte (Start 12 kg, Obergrenze 24 kg, 4-kg-Stufen)
  - Ausfallschritt rückwärts mit Rotation am Kabel: Beine & Hüfte, Stabilität, Ganzkörper (Start 5 kg, Obergrenze 10 kg)
  - Kreuzheben einbeinig mit verankerter Langhantel: Beine & Hüfte, Stabilität (Start 20 kg = leere Stange, Obergrenze 30 kg)
  - Beinstrecker einbeinig, Beinbeuger liegend: Beine & Hüfte
  - Plank Pull Through: Rumpf-Slot in allen Schwerpunkten, dazu Anti-Rotation bei Stabilität
  - Kniebeuge + Schulterdrücken Kugelhantel: Drück-Slot bei Rücken, Beine & Hüfte, Stabilität (Start 8 kg, Obergrenze 12 kg, nie im Supersatz)
  - Hip Thrust einbeinig an der Bank, Glute-Kickback am Kabel: Beine & Hüfte
  - Split Stance Chop Kugelhantel: Rumpf-Slot in allen Schwerpunkten, dazu Anti-Rotation bei Stabilität (Start 4 kg, Obergrenze 8 kg)
- Waden behalten am Beintag ihren Anteil: der gemeinsame Slot würfelt nach Muskelgruppe statt nach Übung
- Nicht aufgenommen, weil schon ähnlich vorhanden: Hip Hinge mit Langhantel, Split Squat mit verankerter Langhantel, Wadenheben am Gerät
- Front Squat bewusst nicht aufgenommen (Langhantel vor dem Körper, LWS)
- Höchstens eine Hüftbeuge-Übung (Kreuzheben-Varianten) pro generiertem Workout
- Neu ausschließbar unter ⚙︎: Kugelhanteln, verankerte Langhantel
- Strava-Typen: SUMO_DEADLIFT, REVERSE_LUNGE, SINGLE_LEG_BARBELL_ROMANIAN_DEADLIFTS, MACHINE_SINGLE_LEG_QUAD_EXTENSION, LEG_CURL_GENERIC, PLANK_PULL_THROUGH, THRUSTER, DUMBBELL_SINGLE_LEG_HIP_THRUST, CABLE_KICKBACK, STANDING_ROTATIONAL_CHOP
