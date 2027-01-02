// Workout-Generator (Phase 2): regelbasiert, offline, ohne KI.
// Katalog mit Tags -> Schwerpunkt-Rezept aus Slots -> gewichtete Zufallsauswahl.
// Regeln (mit Armin festgelegt am 22.11.2026):
// - 4 Schwerpunkte in der Rotation, vorgeschlagen wird der, der am längsten her ist (feste Pläne zählen als Ganzkörper)
// - 5. Schwerpunkt Haltung (20.12.) nur auf Auswahl, nie automatisch
// - 6. Schwerpunkt Lückenfüller (30.12.) nur auf Auswahl: Muskelgruppen, die im Verlauf zu kurz kamen
// - jedes Workout endet mit 2 Rumpfübungen, Rücken- und Beintag haben je 1 Drück-Slot
// - bis zu 3 neue Übungen pro Workout, jeweils mit kurzem Erklärtext
// - nie Übungen mit hoher Last auf dem unteren Rücken; Ausnahme Kreuzheben mit Obergrenze,
//   Steigerung dort höchstens +2,5 kg und nur, wenn alle Ziel-Wdh. geschafft wurden
window.GTGen=(function(){
'use strict';

// Ausrüstung, die man in den Einstellungen ausschließen kann
// Widerstandsbänder: Stärke statt kg (Stufe 1–5, gespeichert als b im Satz)
const BANDS=['Extra leicht','Leicht','Mittel','Stark','Extra stark'];
const bandName=b=>BANDS[(b|0)-1]||'Band';
const EQUIP={barbell:'Langhantel',dumbbell:'Kurzhanteln',cable:'Kabelzug',machine:'Maschinen',smith:'Multipresse',bar:'Klimmzugstange',kettlebell:'Kugelhanteln',landmine:'Verankerte Langhantel'};

// pats: Bewegungsmuster  | eq: Ausrüstung | lws: Last unterer Rücken (low/mid/high)
// w0: Startgewicht für neue Übungen (bewusst leicht) | how: Kurzanleitung für neue Übungen
// strava: exercise_type aus Stravas Upload-Katalog
const C=(id,name,type,strava,o)=>Object.assign({id,name,type,strava,step:type==='time'?5:2.5,rest:60,sets:3,reps:10,secs:0,w0:0,lws:'low',eq:[]},o);
const CAT={};
[
  // ---- schon aus deinen Trainings bekannt (gleiche IDs wie in den Startdaten) ----
  C('dl','Kreuzheben (Langhantel)','weight','BARBELL_DEADLIFT',{pats:['hinge'],hinge:true,eq:['barbell'],lws:'high',lwsOk:true,rest:90,cap:50,note:'LWS: Obergrenze beachten, nur sauber steigern.'}),
  C('incl','Schrägbankdrücken KH','weight','INCLINE_DUMBBELL_BENCH_PRESS',{pats:['press_h'],eq:['dumbbell'],w0:12.5}),
  C('lunge','Ausfallschritt rückwärts KH','weight','DUMBBELL_REVERSE_LUNGE',{pats:['single','balance'],eq:['dumbbell'],reps:20,w0:8,note:'Wdh. = beide Beine zusammen.'}),
  C('row','Rudern brustgestützt','weight','CHEST_SUPPORTED_ROW',{pats:['hpull'],eq:['dumbbell'],w0:15}),
  C('negpu','Negativ-Klimmzüge','bodyweight','NEGATIVE_PULL_UP',{pats:['vpull'],eq:['bar'],reps:6}),
  C('face','Face Pull','weight','FACE_PULL',{pats:['scap'],eq:['cable'],step:1,w0:10}),
  C('deadbug','Deadbug','weight','DEADBUG',{pats:['antiext'],reps:20,rest:45}),
  C('plank','Seitstütz','time','SIDE_PLANK',{pats:['lat'],secs:40,rest:30,sets:4,note:'Abwechselnd links und rechts.'}),
  C('legpress','Beinpresse','weight','MACHINE_LEG_PRESS',{pats:['knee'],eq:['machine'],step:1,reps:15,w0:50}),
  C('calf','Wadenheben stehend','weight','STANDING_CALF_RAISE',{pats:['calf'],eq:['machine'],reps:15,rest:45,w0:10}),
  C('latraise','Seitheben KH','weight','LATERAL_RAISE_GENERIC',{pats:['raise'],eq:['dumbbell'],w0:6}),
  C('oblcr','Seitlicher Crunch','bodyweight','OBLIQUE_CRUNCH',{pats:['lat'],rest:45}),

  // ---- Rücken ----
  C('latpd','Latzug breit','weight','LAT_PULLDOWN',{pats:['vpull'],eq:['cable'],step:1,w0:30,how:'Brust raus, Stange zur oberen Brust ziehen, Ellbogen Richtung Hosentasche. Nicht nach hinten lehnen.'}),
  C('latpdn','Latzug eng, neutraler Griff','weight','NEUTRAL_GRIP_LAT_PULLDOWN',{pats:['vpull'],eq:['cable'],step:1,w0:30,how:'Parallelgriff, Ellbogen eng am Körper zum Brustbein ziehen, oben ganz lang werden lassen.'}),
  C('salpd','Latzug einarmig','weight','SINGLE_ARM_LAT_PULLDOWN',{pats:['vpull'],eq:['cable'],step:1,w0:10,side:true,how:'Einen Griff am Kabel, Ellbogen zur Hüfte ziehen, Oberkörper bleibt ruhig und dreht nicht mit.'}),
  C('cabrow','Rudern am Kabel sitzend','weight','SEATED_CABLE_ROW',{pats:['hpull'],eq:['cable'],step:1,w0:30,how:'Aufrecht sitzen, Knie leicht gebeugt, Griff zum Bauchnabel. Oberkörper schwingt nicht mit, der Rücken bleibt neutral.'}),
  C('mrow','Rudermaschine','weight','MACHINE_SEATED_ROW',{pats:['hpull'],eq:['machine'],step:1,w0:30,how:'Brust ans Polster, Griffe zu dir ziehen, Schulterblätter am Ende zusammen, langsam zurück.'}),
  C('dbrow','Einarmiges Rudern KH','weight','DUMBBELL_ROW',{pats:['hpull'],eq:['dumbbell'],w0:15,side:true,how:'Knie und Hand auf der Bank abstützen, Rücken flach. Hantel zur Hüfte ziehen, nicht reißen.'}),
  // Seal Row raus (Armin, 23.11.): keine passende Bank im Studio
  C('sapd','Überzug am Kabel (gestreckte Arme)','weight','STRAIGHT_ARM_PULLDOWN',{pats:['scap','vpull'],eq:['cable'],step:1,w0:15,how:'Stehend, Arme fast gestreckt, Stange oder Seil in einem Bogen zu den Oberschenkeln drücken. Rumpf fest, kein Hohlkreuz.'}),
  C('pullap','Pull-Apart am Kabel','weight','CABLE_PULL_APART',{pats:['scap'],eq:['cable'],step:1,w0:5,reps:12,how:'Zwei Kabel überkreuz greifen, Arme auf Schulterhöhe auseinanderziehen, Schulterblätter zusammen. Leichtes Gewicht.'}),

  // ---- Haltung (Armin, 20.12.): oberer Rücken, Schulterblatt, Außenrotation, BWS. Leicht, langsam, oben 2 s halten. Alles LWS-arm. ----
  C('rfly','Reverse Butterfly Maschine','weight','MACHINE_REAR_DELT_REVERSE_FLY',{pats:['rearfly'],eq:['machine'],step:1,w0:15,reps:12,rest:45,how:'Brust ans Polster, Arme fast gestreckt auf Schulterhöhe nach hinten öffnen, Schulterblätter zusammen, 2 s halten, langsam zurück. Schultern bleiben unten, leichtes Gewicht.'}),
  C('irfly','Reverse Fly bauchlings auf der Schrägbank','weight','INCLINE_REVERSE_FLY',{pats:['rearfly'],eq:['dumbbell'],w0:2,reps:12,rest:45,how:'Bauchlings auf die Schrägbank (ca. 30°), Brust liegt auf, die Bank trägt den Rücken. Leichte Hanteln seitlich zum „T“ heben, 2 s halten. Abwechselnd auch schräg nach vorne zum „Y“. 2–4 kg reichen völlig.'}),
  C('extrot','Außenrotation am Kabel','weight','FORTY_FIVE_DEGREE_CABLE_EXTERNAL_ROTATION',{pats:['extrot'],eq:['cable'],step:1,w0:2.5,reps:12,rest:45,side:true,how:'Seitlich zum Kabel auf Ellbogenhöhe, Handtuch zwischen Ellbogen und Körper klemmen. Unterarm vom Bauch nach außen drehen, Ellbogen bleibt am Körper, langsam zurück. Ganz leicht anfangen.'}),
  C('wallsl','Wandengel','bodyweight','WALL_SLIDE',{pats:['tspine'],reps:10,rest:45,how:'Rücken, Hinterkopf und Po an die Wand, Füße eine Fußlänge davor, Kinn leicht zurück. Arme wie ein „U“ an die Wand, langsam nach oben gleiten und wieder runter, ohne dass der untere Rücken ins Hohlkreuz geht. Nur so hoch, wie die Arme die Wand berühren.'}),

  // ---- Drücken ----
  C('mchest','Brustpresse Maschine','weight','MACHINE_CHEST_PRESS',{pats:['press_h'],eq:['machine'],step:1,w0:30,how:'Griffe auf Brusthöhe, Schulterblätter nach hinten-unten, ruhig drücken, nicht ganz durchstrecken.'}),
  C('dbbench','Bankdrücken KH','weight','DUMBBELL_BENCH_PRESS',{pats:['press_h'],eq:['dumbbell'],w0:15,how:'Flachbank, Füße fest am Boden, Hanteln über der Brust zusammenführen. Kein Hohlkreuz.'}),
  C('mshoulder','Schulterpresse Maschine','weight','MACHINE_SEATED_SHOULDER_PRESS',{pats:['press_v'],eq:['machine'],step:1,w0:20,how:'Rücken ans Polster, Griffe über Kopf drücken. Rückenlehne entlastet die LWS.'}),
  C('dbshoulder','Schulterdrücken KH sitzend','weight','SEATED_DUMBBELL_SHOULDER_PRESS',{pats:['press_v'],eq:['dumbbell'],w0:10,how:'Bank fast senkrecht, Rücken anlehnen, Hanteln von Ohrhöhe nach oben drücken.'}),
  C('cablat','Seitheben am Kabel','weight','CABLE_LATERAL_RAISE',{pats:['raise'],eq:['cable'],step:1,w0:4,side:true,how:'Seitlich zum Kabelturm, Griff mit dem entfernten Arm, seitlich bis Schulterhöhe heben. Kein Schwung.'}),

  // ---- Beine & Hüfte ----
  C('slpress','Beinpresse einbeinig','weight','MACHINE_SINGLE_LEG_PRESS',{pats:['knee','single'],eq:['machine'],step:1,w0:30,side:true,how:'Ein Fuß mittig auf die Platte, Knie zeigt Richtung Fuß. Nur so tief, dass das Becken nicht abkippt.'}),
  C('smithlunge','Ausfallschritt an der Multipresse','weight','SMITH_MACHINE_LUNGE',{pats:['single','knee'],eq:['smith'],w0:20,side:true,how:'Stange auf dem oberen Rücken, Schrittstellung, gerade nach unten bis das hintere Knie fast den Boden berührt. Die Führung gibt Halt.'}),
  C('splitsq','Statischer Ausfallschritt KH','weight','STATIC_LUNGE',{pats:['single','balance'],eq:['dumbbell'],w0:8,side:true,how:'Schrittstellung bleibt stehen, nur hoch und runter. Oberkörper aufrecht, Hanteln hängen locker.'}),
  C('latlunge','Seitlicher Ausfallschritt','weight','LATERAL_LUNGE',{pats:['single','balance'],eq:['dumbbell'],w0:6,note:'Wdh. = beide Seiten zusammen.',how:'Breiter Schritt zur Seite, Hüfte nach hinten setzen, das andere Bein bleibt gestreckt. Hantel vor der Brust.'}),
  C('walklunge','Ausfallschritte gehend KH','weight','DUMBBELL_WALKING_LUNGES',{pats:['single','balance'],eq:['dumbbell'],w0:6,reps:20,note:'Wdh. = Schritte gesamt.',how:'Im Gehen abwechselnd tiefe Ausfallschritte. Langsam, Knie bleibt über dem Fuß.'}),
  C('legcurl','Beinbeuger sitzend','weight','MACHINE_LEG_CURL_SEATED',{pats:['ham'],eq:['machine'],step:1,w0:25,how:'Polster knapp über der Ferse, Beine nach unten-hinten beugen, langsam zurück.'}),
  C('slegcurl','Beinbeuger stehend einbeinig','weight','STANDING_LEG_CURL',{pats:['ham','single'],eq:['machine'],step:1,w0:10,side:true,how:'An der Maschine stehen, Ferse zum Po ziehen, Hüfte bleibt gerade.'}),
  C('hipraise','Hüftheben (Glute Bridge)','bodyweight','HIP_RAISE',{pats:['hipext'],reps:12,how:'Rückenlage, Füße aufgestellt, Po hoch bis Knie, Hüfte und Schultern eine Linie bilden. Kurz halten. Kein Hohlkreuz, der Po macht die Arbeit. Optional Hantel auf die Hüfte.'}),
  C('slhip','Hüftheben einbeinig','bodyweight','SINGLE_LEG_HIP_RAISE',{pats:['hipext','balance'],reps:10,side:true,how:'Wie Hüftheben, aber ein Bein gestreckt in der Luft. Becken bleibt waagerecht.'}),
  C('scalf','Wadenheben sitzend','weight','SEATED_CALF_RAISE',{pats:['calf'],eq:['machine'],step:1,reps:15,rest:45,w0:20,how:'Polster auf die Knie, Fersen tief runter, dann ganz hoch auf die Zehen.'}),
  C('rdl','Rumänisches Kreuzheben KH','weight','DUMBBELL_ROMANIAN_DEADLIFTS',{pats:['hinge','ham'],hinge:true,eq:['dumbbell'],lws:'mid',w0:10,how:'Knie leicht gebeugt, Hüfte nach hinten schieben, Hanteln an den Beinen entlang bis knapp unters Knie. Rücken bleibt gerade, leicht anfangen.'}),
  C('slrdl','Kreuzheben einbeinig KH','weight','SINGLE_LEG_ROMANIAN_DEADLIFTS',{pats:['balance','ham'],hinge:true,eq:['dumbbell'],lws:'mid',w0:6,reps:10,side:true,how:'Auf einem Bein, das andere geht gestreckt nach hinten, Oberkörper kippt wie eine Wippe. Wenig Gewicht, Balance ist das Ziel.'}),

  // ---- Abs-Workout (BWS Beginner Abs, Armin 28.11.): mind. eine davon in jedem Workout ----
  C('cablecr','Kabel-Crunch kniend','weight','CABLE_CRUNCH',{pats:['abs','flex'],eq:['cable'],lws:'mid',step:1,w0:15,reps:12,rest:60,abs:true,how:'Unter dem oberen Kabelzug knien, Seil neben dem Gesicht. Mit dem Bauch einrollen, Kinn Richtung Knie, 1 s halten, langsam zurück. Rücken nur leicht runden, nicht aus der Hüfte ziehen.'}),
  C('legraise','Beinheben liegend','bodyweight','LEG_RAISE_GENERIC',{pats:['abs','flex'],lws:'mid',reps:10,rest:60,abs:true,how:'Rückenlage, Beine gestreckt, unteren Rücken aktiv auf den Boden drücken. Beine bis 90° heben, langsam senken, Füße berühren den Boden nicht. Hebt sich das Hohlkreuz: Knie leicht anwinkeln.'}),
  C('hollow','Hollow Body Hold','time','',{pats:['abs','antiext'],secs:30,rest:60,abs:true,how:'Rückenlage, unteren Rücken flach in den Boden. Schultern und gestreckte Beine leicht anheben, Arme lang nach hinten, Körper bildet ein „C“. Halten, bis die Form nachlässt. Leichter: Arme nach vorne.'}),
  C('thread','Seitstütz Thread the Needle','bodyweight','',{pats:['abs','lat'],reps:10,rest:60,side:true,abs:true,how:'Seitstütz auf dem Unterarm, Hüfte oben, freier Arm zur Decke. Arm unter dem Körper durchfädeln und Schultern/Hüfte Richtung Boden drehen, zurück. Hüfte bleibt oben, Rücken gerade.'}),

  // ---- Rumpf & Stabilität ----
  C('pallof','Pallof Press','weight','PALLOF_PRESS',{pats:['antirot','balance'],eq:['cable'],step:1,w0:5,reps:10,rest:45,side:true,how:'Seitlich zum Kabel auf Brusthöhe, Griff vor der Brust, Arme gerade nach vorne strecken und 2 s halten. Der Rumpf darf sich nicht wegdrehen lassen.'}),
  C('plankh','Unterarmstütz','time','PLANK_HOLD',{pats:['antiext'],secs:40,rest:30,how:'Unterarme unter den Schultern, Körper eine Linie, Po und Bauch fest. Kein Hohlkreuz, lieber kürzer und sauber.'}),
  C('bdeadbug','Deadbug mit Band','bodyweight','BANDED_DEADBUG',{pats:['antiext'],reps:16,rest:45,how:'Wie Deadbug, aber ein Band über dem Kopf (oder ums Kabel) unter Spannung halten. Unterer Rücken bleibt am Boden.'}),
  C('sideleg','Seitstütz mit Beinheben','bodyweight','SIDE_PLANK_LEG_RAISE',{pats:['lat','balance'],reps:10,rest:45,side:true,how:'Seitstütz halten und das obere Bein langsam heben und senken. Hüfte bleibt oben.'}),
  C('birddog','Bird Dog','bodyweight','BIRD_DOG',{pats:['antiext','balance'],reps:10,rest:45,side:true,how:'Vierfüßlerstand, Rücken flach wie ein Tisch. Gegenüberliegenden Arm und Bein lang strecken, 2 s halten, zurück. Becken bleibt waagerecht, kein Hohlkreuz.'}),
  C('revcr','Umgekehrter Crunch','bodyweight','REVERSE_CRUNCH',{pats:['flex'],reps:12,rest:45,how:'Rückenlage, Knie zur Brust rollen, Becken hebt leicht ab. Langsam ablassen, kein Schwung.'}),
  C('hkr','Knieheben hängend','bodyweight','HANGING_KNEE_RAISE',{pats:['flex'],eq:['bar'],reps:10,rest:45,how:'An der Stange hängen, Knie kontrolliert zur Brust ziehen, langsam runter. Nicht schaukeln.'}),

  // ---- Zuhause (Armin, 03.12.): nur Körpergewicht und Widerstandsbänder, alles LWS-schonend. Nur im Heimplan, nie im Generator. ----
  // Typ 'band': geloggt wird Bandstärke (BANDS) × Wdh. statt kg. Liegestütz/Kniebeuge ohne Strava-Typ (Name im Katalog unklar) -> nur Beschreibung.
  C('h_row','Rudern mit Band','band','ROW_GENERIC',{pats:['hpull'],home:true,reps:15,rest:45,how:'Band auf Brusthöhe an Türanker oder Pfosten, einen Schritt zurück. Aufrecht stehen, Knie locker, Griffe zum Bauch ziehen, Schulterblätter zusammen, 1 s halten, langsam zurück.'}),
  C('h_push','Liegestütz erhöht','bodyweight','',{pats:['press_h'],home:true,reps:12,rest:45,how:'Hände schulterbreit auf Tisch, Fensterbank oder Sofalehne. Körper eine Linie, Po und Bauch fest, kein Durchhängen (schont die LWS). Brust zur Kante, wegdrücken. Leichter: höhere Kante, schwerer: tiefere.'}),
  C('h_squat','Kniebeuge zum Stuhl','bodyweight','',{pats:['knee'],home:true,reps:15,rest:45,how:'Vor einen Stuhl stellen, Füße hüftbreit. Hüfte nach hinten setzen, bis der Po den Stuhl kurz antippt, dann hochdrücken. Oberkörper aufrecht, Knie zeigen Richtung Zehen. Schwerer: Band über den Knien.'}),
  C('h_pullap','Pull-Apart mit Band','band','BAND_PULLAPARTS',{pats:['scap'],home:true,reps:15,rest:45,how:'Band schulterbreit vor der Brust greifen, Arme fast gestreckt. Band auseinanderziehen bis zur Brust, Schulterblätter zusammen, langsam zurück. Schultern bleiben unten.'}),
  C('h_lunge','Ausfallschritt rückwärts','bodyweight','REVERSE_LUNGE',{pats:['single','balance'],home:true,reps:20,rest:45,note:'Wdh. = beide Beine zusammen.',how:'Abwechselnd einen großen Schritt nach hinten, hinteres Knie fast zum Boden, vorne drückt die Ferse hoch. Oberkörper aufrecht. Bei Wackeln mit einer Hand an der Wand halten.'}),
  C('h_pallof','Pallof Press mit Band','band','PALLOF_PRESS',{pats:['antirot'],home:true,reps:10,rest:45,side:true,how:'Band auf Brusthöhe seitlich festmachen, seitlich dazu stehen. Griff vor der Brust, Arme gerade nach vorne strecken, 2 s halten, zurück. Der Rumpf lässt sich nicht wegdrehen.'}),
  C('h_latpd','Latzug mit Band kniend','band','LAT_PULLDOWN',{pats:['vpull'],home:true,reps:15,rest:45,how:'Band oben an der Tür (Türanker) befestigen, davor knien. Ellbogen Richtung Hosentasche ziehen, Brust bleibt oben, nicht nach hinten lehnen.'}),

  // ---- Lückenfüller (Armin, 30.12.): Muskelgruppen, die laut Trainingsverlauf zu kurz kommen, plus zwei funktionale Übungen ----
  C('tripush','Trizepsdrücken am Kabel','weight','CABLE_TRICEPS_PUSHDOWN',{pats:['triceps'],eq:['cable'],step:1,w0:12,reps:12,how:'Seil oder Stange am oberen Kabelzug, Ellbogen fest am Körper. Nach unten strecken, unten 1 s halten, langsam zurück. Oberkörper bleibt ruhig, nur die Unterarme bewegen sich.'}),
  C('tri1','Trizepsstrecken einarmig am Kabel','weight','CABLE_SINGLE_ARM_TRICEPS_PUSHDOWN',{pats:['triceps'],eq:['cable'],step:1,w0:5,reps:12,rest:45,side:true,how:'Ein Griff am oberen Kabelzug, Ellbogen am Körper, Arm ganz strecken und langsam zurück. Leicht anfangen, kein Schwung aus der Schulter.'}),
  C('bandwalk','Seitgang mit Band','band','LATERAL_WALKS_WITH_BAND_AT_ANKLES',{pats:['abduct'],prefer:true,reps:20,rest:45,note:'Wdh. = Schritte gesamt, halb nach links, halb nach rechts.',how:'Miniband um die Knöchel (leichter: über die Knie), leicht in die Knie. Kleine Schritte zur Seite, das Band bleibt immer gespannt, Zehen zeigen nach vorne. Oberkörper nicht wackeln lassen. Erst nach links, dann zurück nach rechts.'}),
  C('mabd','Abduktorenmaschine','weight','MACHINE_HIP_ABDUCTION',{pats:['abduct'],eq:['machine'],step:1,w0:25,reps:15,rest:45,how:'Rücken ans Polster, Knie gegen die Polster nach außen drücken, 1 s halten, langsam zurück. Becken bleibt ruhig sitzen.'}),
  // Bewusst beidhändig: 30 kg in einer Hand belasten die LWS mehr als 30 kg in jeder Hand (McGill 2013, Ergonomics). Darum kein Koffertragen.
  C('farmer','Farmer’s Walk','weight','FARMERS_WALK',{pats:['carry'],eq:['dumbbell'],lws:'mid',w0:12.5,cap:20,reps:40,repSec:1,rest:75,note:'kg je Hand, Wdh. = Schritte gesamt. LWS: Obergrenze beachten.',how:'In jede Hand eine gleich schwere Hantel, aufrecht stehen, Schultern hinten-unten, Bauch fest. Ruhig und in kleinen Schritten gehen, nicht ins Hohlkreuz fallen. Beim Aufheben in die Knie gehen oder die Hanteln von der Bank nehmen.'}),

  // ---- Abwechslung (Armin, 02.01.): Auswahl aus seinem Fitness+-Plan. Front Squat bewusst nicht dabei (Langhantel vorne, LWS). ----
  // hinge: Hüftbeuge-Übung, höchstens eine pro Workout | acc: nur für Slots mit dem ersten Muster, ersetzt beim Würfeln keine Grundübung | solo: nie im Supersatz
  C('kbsumo','Sumo-Kreuzheben Kugelhantel','weight','SUMO_DEADLIFT',{pats:['hipext','hinge'],eq:['kettlebell'],lws:'mid',hinge:true,step:4,fullStep:true,w0:12,cap:24,note:'LWS: Obergrenze beachten, Rücken bleibt gerade.',how:'Breiter Stand, Zehen leicht nach außen, Kugelhantel zwischen den Füßen. Hüfte nach hinten und Knie nach außen, Brust bleibt oben, dann aus Beinen und Po aufstehen. Rücken bleibt gerade, oben nicht ins Hohlkreuz lehnen.'}),
  C('rotlunge','Ausfallschritt + Rotation am Kabel','weight','REVERSE_LUNGE',{pats:['single','balance'],eq:['cable'],lws:'mid',step:1,w0:5,cap:10,sets:2,reps:12,side:true,note:'Leicht bleiben, es geht um Kontrolle.',how:'Kabel auf Brusthöhe, Griff mit gestreckten Armen halten. Ein Bein zurück in den Ausfallschritt, Brustkorb langsam zum vorderen Bein drehen, zurück und aufstehen. Becken bleibt vorne, die Drehung kommt aus der Brustwirbelsäule.'}),
  C('lmrdl','Kreuzheben einbeinig Landmine','weight','SINGLE_LEG_BARBELL_ROMANIAN_DEADLIFTS',{pats:['balance','ham'],eq:['landmine'],lws:'mid',hinge:true,w0:20,cap:30,sets:2,reps:12,side:true,note:'kg = Stange (20) + Scheiben. LWS: Obergrenze beachten.',how:'Stangenende mit der Hand gegenüber dem Standbein greifen, Standbein leicht gebeugt. Hüfte nach hinten schieben, das freie Bein geht gestreckt mit, Becken bleibt waagerecht. Rücken gerade, nur so tief, wie es ohne Runden geht. Die geführte Stange hilft beim Gleichgewicht.'}),
  C('slext','Beinstrecker einbeinig','weight','MACHINE_SINGLE_LEG_QUAD_EXTENSION',{pats:['quad','knee'],eq:['machine'],acc:true,step:1,w0:7.5,sets:2,reps:15,rest:45,side:true,how:'Drehpunkt der Maschine auf Kniehöhe, Polster knapp über dem Fuß, Rücken ans Polster. Ein Bein strecken, oben 1 s halten, langsam zurück. Kein Schwung.'}),
  C('lyingcurl','Beinbeuger liegend','weight','LEG_CURL_GENERIC',{pats:['ham'],eq:['machine'],step:1,w0:10,reps:15,how:'Bauchlage, Knie knapp hinter der Polsterkante, Rolle knapp über der Ferse. Fersen zum Po ziehen, langsam zurück. Hüfte bleibt auf dem Polster, sonst geht es ins Hohlkreuz.'}),
  C('pullthru','Plank Pull Through','weight','PLANK_PULL_THROUGH',{pats:['antirot','antiext'],eq:['dumbbell'],step:2,w0:4,reps:16,rest:45,note:'Wdh. = beide Seiten zusammen.',how:'Hoher Stütz, Füße etwas breiter, Hantel neben einer Hand. Mit der anderen Hand unter dem Körper durchgreifen und die Hantel auf die andere Seite ziehen, dann wechseln. Hüfte bleibt ruhig und parallel zum Boden, kein Hohlkreuz. Leichter: Knie am Boden.'}),
  // zweite Runde (Armin, 02.01.): nur, was es noch nicht gab. Doppelt und deshalb nicht dabei: Hip Hinge Langhantel, Split Squat, Wadenheben
  C('kbthrust','Kniebeuge + Schulterdrücken Kugelhantel','weight','THRUSTER',{pats:['press_v','knee'],eq:['kettlebell'],lws:'mid',acc:true,solo:true,step:4,fullStep:true,w0:8,cap:12,sets:2,reps:10,side:true,note:'LWS: Obergrenze beachten, oben kein Hohlkreuz.',how:'Kugelhantel mit einer Hand an der Schulter halten, Ellbogen nah am Körper. In die Kniebeuge, aufstehen und die Hantel mit dem Schwung der Beine über Kopf drücken. Bauch und Po fest, Rippen unten, nicht nach hinten oder zur Seite lehnen.'}),
  C('slthrust','Hip Thrust einbeinig an der Bank','weight','DUMBBELL_SINGLE_LEG_HIP_THRUST',{pats:['hipext'],eq:['kettlebell'],step:4,w0:4,sets:2,reps:12,side:true,how:'Schulterblätter auf die Bankkante, Gewicht auf die Hüfte, ein Fuß am Boden, das andere Knie angehoben. Hüfte heben, bis Knie, Hüfte und Schultern eine Linie bilden, 1 s halten, langsam senken. Kinn leicht zur Brust, der Po arbeitet, nicht der untere Rücken.'}),
  C('kickback','Glute-Kickback am Kabel','weight','CABLE_KICKBACK',{pats:['hipext'],eq:['cable'],step:1,w0:5,sets:2,reps:15,rest:45,side:true,how:'Fußschlaufe am unteren Kabelzug, mit den Händen am Gerät abstützen, Oberkörper leicht vorgebeugt. Bein gestreckt nach hinten führen, 1 s halten, langsam zurück. Nur so weit, wie das Becken ruhig bleibt, kein Hohlkreuz.'}),
  C('chop','Split Stance Chop Kugelhantel','weight','STANDING_ROTATIONAL_CHOP',{pats:['antirot'],eq:['kettlebell'],lws:'mid',step:4,fullStep:true,w0:4,cap:8,sets:2,reps:15,rest:45,side:true,note:'Leicht und langsam, kein Schwung.',how:'Schrittstellung, Kugelhantel mit beiden Händen. Kontrolliert schräg von der hinteren Hüfte zur vorderen Schulter führen und zurück. Brustkorb und Schultern drehen mit, das Becken bleibt ruhig, der untere Rücken verdreht sich nicht.'}),

  // ---- Dehnen zum Abschluss (Armin, 23.11.): Zeit pro Seite, alles im Liegen/Knien oder Stehen, keine Vorbeuge im Sitzen ----
  // Kein Strava-exercise_type: landet beim Upload nur als Text in der Beschreibung, nicht als Kraftsatz.
  ...[
    ['st_hipflex','Hüftbeuger-Dehnung im Halbknien','Ein Knie am Boden (Polster drunter), Po anspannen und Becken leicht nach vorne schieben, bis es vorne an der Hüfte zieht. Kein Hohlkreuz. Entlastet den unteren Rücken.'],
    ['st_glute','Gesäß-Dehnung in Rückenlage (Figur 4)','Rückenlage, einen Knöchel aufs andere Knie legen und das untere Bein sanft zur Brust ziehen. Kopf und Rücken bleiben am Boden.'],
    ['st_ham','Beinbeuger-Dehnung mit Handtuch','Rückenlage, Handtuch oder Band um den Fuß, gestrecktes Bein langsam anheben, bis es hinten am Oberschenkel zieht. Das andere Bein bleibt am Boden.'],
    ['st_quad','Oberschenkel-Dehnung seitlich liegend','Auf der Seite liegen, oberen Fuß greifen und Ferse zum Po ziehen. Knie bleiben zusammen, Hüfte leicht nach vorne.'],
    ['st_calf','Waden-Dehnung an der Wand','Hände an die Wand, ein Bein gestreckt nach hinten, Ferse bleibt am Boden. Hüfte nach vorne schieben.'],
    ['st_lat','Lat-Dehnung am Gerät','Mit einer Hand an einer Stange oder einem Gerät festhalten, Hüfte nach hinten-seitlich schieben, bis es seitlich am Rücken zieht. Rücken lang, nicht rund.'],
    ['st_chest','Brust-Dehnung am Türrahmen','Unterarm an Rahmen oder Gerätepfosten, Ellbogen auf Schulterhöhe, Oberkörper langsam wegdrehen, bis es in der Brust zieht.'],
    ['st_openbook','Open Book in Seitenlage','Seitlich liegen, Knie angewinkelt übereinander (Kissen unter den Kopf). Arme gestreckt vor dir, den oberen Arm in einem Bogen zur anderen Seite aufklappen, Blick folgt der Hand. Knie bleiben zusammen, die Drehung kommt aus der Brustwirbelsäule.'],
    ['st_child','Kindhaltung','Kniend, Po zu den Fersen, Arme weit nach vorne strecken und ruhig in den Rücken atmen. Bei Druck im unteren Rücken die Knie weiter öffnen.'],
  ].map(([id,name,how])=>C(id,name,'time','',{pats:[id],secs:30,sets:id==='st_child'?2:1,side:id!=='st_child',rest:10,step:5,stretch:true,how})),
].forEach(e=>CAT[e.id]=e);
CAT.cardio={id:'cardio',name:'Cardio Aufwärmen',type:'time',strava:'CARDIO_GENERIC',step:0,rest:30,sets:1,secs:600,pats:[],eq:[],lws:'low'};

const FOCI=[
  {id:'ruecken',name:'Rücken',short:'Zug vertikal und horizontal, Schulterblätter'},
  {id:'beine',name:'Beine & Hüfte',short:'Knielastig, Maschinen, einbeinig, LWS-schonend'},
  {id:'stabi',name:'Stabilität & Rumpf',short:'Balance, Anti-Rotation, Anti-Extension'},
  {id:'ganz',name:'Ganzkörper',short:'Kreuzheben, Drücken, Beine, Zug'},
  // manual: nur auf Auswahl, nie automatisch vorgeschlagen (Armin, 20.12.)
  {id:'haltung',name:'Haltung',short:'Schulterblatt, Außenrotation, BWS · leicht, langsam, oben 2 s halten',manual:true},
  // Auswertung vom 30.12. (14 Einheiten seit 15.11.): Waden, seitliche Schulter, Hüft-Abduktoren und Trizeps am wenigsten trainiert
  {id:'luecken',name:'Lückenfüller',short:'Waden, seitliche Schulter, Trizeps, Hüft-Außenseite · plus Farmer’s Walk und Seitgang',manual:true},
];
const ROT=FOCI.filter(f=>!f.manual);
// Rezepte: jeder Slot = Liste erlaubter Bewegungsmuster. Am Ende kommen immer die 2 Rumpf-Slots,
// macht 7 Übungen + Cardio. Mehr passt laut deinen Strava-Einheiten (gut 8 min pro Übung) nicht in 60–70 min.
const TPL={
  ruecken:[['vpull'],['hpull'],['vpull','hpull'],['scap'],['press_h','press_v']],
  beine:[['knee'],['single'],['ham'],['hipext','calf','quad'],['press_h','press_v']],
  stabi:[['balance'],['hpull'],['single','knee'],['press_v','press_h'],['antirot']],
  ganz:[['hinge'],['press_h'],['knee','single'],['vpull','hpull'],['hpull','vpull','scap']],
  haltung:[['hpull'],['scap'],['rearfly'],['extrot'],['tspine']], // bewusst ohne Drück-Slot
  luecken:[['calf'],['raise'],['triceps'],['abduct'],['carry']], // funktional: Seitgang mit Band, Farmer's Walk
};
// Haltung: höhere Wiederholungen statt mehr Gewicht
const MIN_REPS={haltung:{hpull:12,scap:15},luecken:{raise:12}};
const CORE=[['abs'],['antiext','flex','lat','antirot']]; // 1. Rumpf-Slot immer aus dem Abs-Workout
const MAX_NEW=3;
// Dehnen zum Abschluss: 3 Slots je Schwerpunkt
const STRETCH={
  ruecken:[['st_lat'],['st_chest'],['st_hipflex','st_glute','st_child']],
  beine:[['st_hipflex'],['st_ham','st_quad'],['st_glute','st_calf']],
  stabi:[['st_hipflex'],['st_glute','st_child'],['st_lat','st_chest']],
  ganz:[['st_hipflex'],['st_ham','st_glute'],['st_lat','st_chest']],
  haltung:[['st_chest'],['st_hipflex'],['st_openbook']],
  luecken:[['st_calf'],['st_glute'],['st_chest']],
};
const isStretchSlot=pats=>pats.every(p=>/^st_/.test(p));
const allSlots=focus=>(TPL[focus]||TPL.ganz).concat(CORE,STRETCH[focus]||STRETCH.ganz);
// Bodenübungen auf der Matte (Armin, 28.11.): kommen gesammelt ans Ende, damit kein Pendeln Gerät ↔ Matte
const FLOOR=new Set(['legraise','hollow','thread','deadbug','plank','oblcr','hipraise','slhip','plankh','bdeadbug','sideleg','revcr','birddog','pullthru','st_openbook','st_hipflex','st_glute','st_ham','st_quad','st_child']);
const isFloor=id=>FLOOR.has(id);
// Reihenfolge: Cardio, Geräte/Stehen, Matte (Kraft, dann Dehnen), zum Schluss Dehnen im Stehen
function rank(it){ if(it.ex==='cardio') return 0; const st=CAT[it.ex]&&CAT[it.ex].stretch; return isFloor(it.ex)?(st?3:2):(st?4:1); }
function order(items){ return items.map((it,i)=>({it,i})).sort((a,b)=>rank(a.it)-rank(b.it)||a.i-b.i).map(x=>x.it); }

// Supersätze (Armin, 03.12.): zwei Übungen abwechselnd, A → kurzer Wechsel → B → Pause → A …
// Studienlage (Zhang/Weakley 2025, Sports Med): ~1/3 kürzer, gleiches Volumen, gleiche Kraft und Hypertrophie,
// am besten mit Gegenspielern (Zug + Druck) oder Ober- + Unterkörper; nie zwei Übungen für dieselbe Region.
const SS_MAX=3, SS_SWITCH=20, SS_REST=75;
const REGION={press_h:'push',press_v:'push',raise:'push',vpull:'pull',hpull:'pull',scap:'pull',
  triceps:'push',abduct:'legs', // carry fehlt bewusst: Farmer's Walk braucht freie Hände und Platz, nie im Supersatz
  rearfly:'pull',extrot:'pull',tspine:'pull',
  knee:'legs',single:'legs',ham:'legs',hipext:'legs',quad:'legs',calf:'legs',hinge:'legs',balance:'legs',
  antirot:'core',abs:'core',flex:'core',antiext:'core',lat:'core'};
// einzelne Paare, die im Studio nicht klappen und die keine allgemeine Regel abdeckt: ['id1','id2']
const NOPAIR=[];
const regionOf=e=>REGION[(e.pats||[])[0]]||'';
// passt das Paar? Nur Geräte/Stehen (keine Matte, kein Cardio, kein Dehnen), Kreuzheben immer allein,
// höchstens eine Übung mit LWS-Last, verschiedene Regionen, nicht zweimal an der Stange hängen
function pairScore(a,b){
  const ok=e=>e&&e.id!=='cardio'&&e.id!=='dl'&&!e.solo&&!e.stretch&&!isFloor(e.id)&&e.lws!=='high'&&regionOf(e);
  if(!ok(a)||!ok(b)) return 0;
  if(a.lws!=='low'&&b.lws!=='low') return 0;
  const ra=regionOf(a), rb=regionOf(b);
  if(ra===rb) return 0;
  if((a.eq||[]).includes('bar')&&(b.eq||[]).includes('bar')) return 0;
  // nie zwei feste Maschinen (inkl. Multipresse) in einem Paar (Armin, 13.12.: Beinpresse + Brustpresse ging im Studio
  // nicht): zwei Geräte blockieren, je Sitz/Polster einstellen, Laufweg. Maschine + Kabel/Kurzhantel geht weiter.
  const fixed=e=>(e.eq||[]).some(q=>q==='machine'||q==='smith');
  if(fixed(a)&&fixed(b)) return 0;
  if(NOPAIR.some(([x,y])=>(a.id===x&&b.id===y)||(a.id===y&&b.id===x))) return 0;
  const rs=[ra,rb].sort().join('+');
  let sc=rs==='pull+push'?3:(rs.includes('legs')&&!rs.includes('core'))?2:1;
  const same=(a.eq||[]).find(q=>(b.eq||[]).includes(q));
  if(same==='cable') sc+=2; else if(same==='dumbbell') sc+=1;   // eine Station statt zwei Geräte blockieren
  return sc;
}
// Reihenfolge wie order(), dann bis zu 3 Paare bilden; B steht direkt hinter A, beide tragen ss = Paarnummer
function finalize(S,items){
  const list=order(items.map(i=>{ const c=Object.assign({},i); delete c.ss; return c; }));
  if(S.settings&&S.settings.ssOff) return list;
  const ex=list.map(i=>info(S,i.ex)), cand=[];
  for(let i=0;i<list.length;i++) for(let j=i+1;j<list.length;j++){ const sc=pairScore(ex[i],ex[j]); if(sc) cand.push({i,j,sc}); }
  cand.sort((x,y)=>y.sc-x.sc||(x.j-x.i)-(y.j-y.i)||x.i-y.i);
  const partner={}; let n=0;
  for(const c of cand){ if(n>=SS_MAX) break; if(c.i in partner||c.j in partner) continue; partner[c.i]=c.j; partner[c.j]=c.i; n++; }
  const out=[], placed=new Set(); let k=0;
  list.forEach((it,i)=>{ if(placed.has(i)) return; placed.add(i);
    if(!(i in partner)){ out.push(it); return; }
    const j=partner[i]; placed.add(j); k++; it.ss=k; list[j].ss=k; out.push(it,list[j]); });
  return out;
}
const V=7; // Version des gespeicherten Vorschlags: höher = alte Vorschläge werden neu erzeugt
const DAY=86400000;

const focusName=id=>(FOCI.find(f=>f.id===id)||{name:'Training'}).name;
// welcher Schwerpunkt war ein Training? Generator-Trainings tragen ihn, feste Pläne zählen als Ganzkörper
function focusOf(h){ if(h.focus) return h.focus; const m=/^gen:(\w+)/.exec(h.plan||''); return m?m[1]:'ganz'; }
function lastByFocus(S){ const t={}; ROT.forEach(f=>t[f.id]=0); S.history.forEach(h=>{ const f=focusOf(h); if(f in t&&h.start>t[f]) t[f]=h.start; }); return t; }
function suggestFocus(S){ const t=lastByFocus(S); return ROT.slice().sort((a,b)=>t[a.id]-t[b.id])[0].id; }
function weekCount(S,now){ const d=new Date(now||Date.now()); const wd=(d.getDay()+6)%7; d.setHours(0,0,0,0); const mon=d.getTime()-wd*DAY; return S.history.filter(h=>h.start>=mon).length+(S.rides||[]).filter(r=>r.start>=mon).length; }

// Katalogeintrag + deine eigenen Einstellungen (Name, Schritt, Pause, Obergrenze) aus S.exercises
function info(S,id){ const c=CAT[id], o=S.exercises[id]; if(!c) return o||null; if(!o) return c;
  return Object.assign({},c,{name:o.name,type:o.type,step:o.step,rest:o.rest,strava:o.strava||c.strava,cap:o.cap,note:o.note}); }
function lastSession(S,id){ for(let i=S.history.length-1;i>=0;i--){ const e=S.history[i].ex.find(x=>x.ex===id&&x.sets.length); if(e) return {sets:e.sets,start:S.history[i].start}; } return null; }
function known(S){ const k=new Set(); S.history.forEach(h=>h.ex.forEach(e=>k.add(e.ex))); return k; }
function allowed(S,e){
  if(!e||e.id==='cardio'||e.home) return false;            // Heimübungen nur im Heimplan
  if(e.lws==='high'&&!e.lwsOk) return false;                 // Tabu: hohe LWS-Last
  const off=(S.settings&&S.settings.noEquip)||[];
  return !e.eq.some(q=>off.includes(q));
}
// Vorgabe aus einem aktiven Plan übernehmen, wenn die Übung dort vorkommt (z. B. Ausfallschritt 20 Wdh.)
function planPrefs(S,id){ for(const p of S.plans){ if(p.archived||p.home) continue; const i=p.items.find(x=>x.ex===id); if(i) return i; } return null; }

// Zielgewicht: letztes Gewicht, +1 Schritt wenn beim letzten Mal alle Sätze die Ziel-Wdh. erreicht haben.
// Kreuzheben (und alles mit Obergrenze): höchstens +2,5 kg und nie über die Obergrenze (fullStep: Kugelhanteln gibt es nur in 4-kg-Stufen).
function targetWeight(S,e,reps){
  if(e.type==='time'||e.type==='band') return null;
  const l=lastSession(S,e.id); const ws=l?l.sets.filter(s=>s.w!=null):[];
  if(!ws.length) return e.type==='bodyweight'?0:e.w0;
  const w=ws[ws.length-1].w;
  let next=w;
  if(e.type==='weight'&&ws.length>=2&&ws.every(s=>s.r>=reps)){
    const inc=e.cap>0&&!e.fullStep?Math.min(e.step||2.5,2.5):(e.step||2.5);
    next=Math.round((w+inc)*100)/100;
  }
  if(e.cap>0) next=Math.min(next,e.cap);
  return next;
}
function makeItem(S,e,isNew,slot,minReps){
  const pp=planPrefs(S,e.id);
  const sets=pp?pp.sets:e.sets, reps=e.type==='time'?0:Math.max((pp&&pp.reps)||e.reps,minReps||0), secs=e.type==='time'?((pp&&pp.secs)||e.secs):0;
  const it={ex:e.id,sets,reps,secs,isNew:!!isNew,slot};
  const w=targetWeight(S,e,reps); if(w!=null) it.weight=w;
  return it;
}
function pickWeighted(list){ const tot=list.reduce((n,x)=>n+x.w,0); if(tot<=0) return null; let r=Math.random()*tot; for(const x of list){ r-=x.w; if(r<=0) return x.e; } return list[list.length-1].e; }

function candidates(S,pats,usedIds){
  const k=known(S), used=new Set(usedIds||[]);
  return Object.keys(CAT).map(id=>info(S,id)).filter(e=>allowed(S,e)&&!used.has(e.id)&&e.pats.some(p=>pats.includes(p)))
    .map(e=>({e,isNew:!k.has(e.id),last:(lastSession(S,e.id)||{}).start||0}));
}

function generate(S,focus,now){
  now=now||Date.now();
  const slots=allSlots(focus);
  const items=[], used=[]; let fresh=0;
  const cardioPP=planPrefs(S,'cardio');
  items.push({ex:'cardio',sets:1,reps:0,secs:Math.max(600,cardioPP?cardioPP.secs:600),isNew:false,slot:-1});
  const pick=new Array(slots.length).fill(null);
  const choose=(si,onlyNew)=>{
    let c=candidates(S,slots[si],used).filter(x=>!x.e.acc||slots[si].includes(x.e.pats[0]));
    // höchstens eine Hüftbeuge-Übung (Kreuzheben-Varianten) pro Workout, schont die LWS
    if(used.some(id=>CAT[id].hinge)) c=c.filter(x=>!x.e.hinge);
    const st=isStretchSlot(slots[si]), absSlot=slots[si].length===1&&slots[si][0]==='abs';
    const pool=c.filter(x=>!onlyNew||x.isNew).map(x=>{
      let w;
      if(st) return {e:x.e,w:1,isNew:false};                  // Dehnen zählt nicht als „neue Übung“
      if(absSlot) return {e:x.e,w:x.isNew?1:2,isNew:x.isNew,free:true}; // Abs-Pflicht: zählt nicht gegen die 3 neuen
      if(x.isNew) w=fresh<MAX_NEW?1.2:0;                     // neue Übungen: willkommen, aber max. 3
      else{ w=3; const ago=(now-x.last)/DAY; if(ago<3) w=0.8; else if(ago<6) w=1.8; }  // Kürzliches darf ruhen
      return {e:x.e,w,isNew:x.isNew};
    });
    // Waden-Slot am Beintag: Chancen je Muskelgruppe statt je Übung, sonst verdrängen die vielen Po-Übungen die Waden
    if(slots[si].includes('calf')&&slots[si].length>1){
      const grp=x=>slots[si].find(p=>x.e.pats.includes(p));
      pool.forEach(x=>x.g=grp(x)); const n={}; pool.forEach(x=>n[x.g]=(n[x.g]||0)+1);
      pool.forEach(x=>{ x.w*=(x.g==='calf'?2:1)/n[x.g]; });
    }
    // Ganzkörper = Kreuzheben-Tag: der Hinge-Slot nimmt Kreuzheben, solange es erlaubt ist
    const dl=focus==='ganz'&&slots[si].includes('hinge')&&pool.find(x=>x.e.id==='dl');
    // prefer: Standardbesetzung eines Slots (Seitgang statt Maschine), Alternativen nur per Tauschen
    const pref=pool.find(x=>x.e.prefer&&x.w>0);
    const e=dl?dl.e:pref?pref.e:pickWeighted(pool); if(!e) return;
    const pe=pool.find(x=>x.e===e), isNew=pe.isNew; if(isNew&&!pe.free) fresh++;
    const mr=MIN_REPS[focus]&&MIN_REPS[focus][slots[si][0]];
    used.push(e.id); pick[si]=makeItem(S,e,isNew,si,mr);
  };
  // 1. Slots, für die du noch keine passende Übung kennst, bekommen zuerst das Kontingent für neue
  slots.forEach((pats,si)=>{ if(!isStretchSlot(pats)&&pats[0]!=='abs'&&!candidates(S,pats,used).some(x=>!x.isNew)) choose(si,true); });
  // 2. Rest normal füllen
  slots.forEach((pats,si)=>{ if(!pick[si]) choose(si,false); });
  pick.forEach(it=>{ if(it) items.push(it); });
  return {v:V,focus,created:now,items:finalize(S,items)};
}
function slotPats(focus,si){ return allSlots(focus)[si]||[]; }
function minReps(focus,si){ const m=MIN_REPS[focus]; return m&&m[slotPats(focus,si)[0]]||0; }

// grobe Dauer: Arbeit + Pause + Einstellen pro Satz, 1,5 min Wechsel pro Übung (an deinen Strava-Einheiten geeicht)
function estimate(S,items){
  let sec=0;
  const work=(it,e)=>e.type==='time'?(it.secs||40):Math.max(30,(it.reps||10)*(e.repSec||3.5));
  const setWork=(it,e)=>e.side?2*work(it,e)+10:work(it,e);
  // Dehnen ist ein lockerer Abschlussblock ohne Uhr (0.10.1): pauschal 5 min, egal wie viele Übungen drinstehen
  if(items.some(it=>(info(S,it.ex)||{}).stretch)) sec+=300;
  items.forEach((it,k)=>{ const e=info(S,it.ex)||{};
    if(e.stretch) return;
    if(it.ss){ // Supersatz: einmal für das Paar rechnen, wenn A dran ist
      const j=items.findIndex((x,m)=>m!==k&&x.ss===it.ss); if(j>=0&&j<k) return;
      if(j>k){ const b=items[j], eb=info(S,b.ex)||{};
        sec+=Math.max(it.sets,b.sets)*(setWork(it,e)+SS_SWITCH+setWork(b,eb)+SS_REST+20)+120; return; } }
    sec+=it.ex==='cardio'?it.secs+60:e.stretch?it.sets*(e.side?2:1)*(work(it,e)+(e.rest||10)+5)+30:it.sets*(setWork(it,e)+(e.rest||60)+30)+90; });
  return Math.round(sec/60/5)*5;
}

return {BANDS,bandName,V,SS_SWITCH,SS_REST,finalize,pairScore,STRETCH,order,rank,isFloor,CAT,FOCI,EQUIP,TPL,CORE,MAX_NEW,focusName,focusOf,lastByFocus,suggestFocus,weekCount,info,candidates,generate,slotPats,minReps,makeItem,estimate,targetWeight,known};
})();
