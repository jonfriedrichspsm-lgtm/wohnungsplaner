# Wohnungsplaner

Aus einem Foto, Scan oder PDF eines Grundrisses und der angegebenen Wohnfläche wird ein
anpassbares Modell der Wohnung – als 2D-Plan und als 3D-Modell. Läuft komplett im Browser,
ohne Server: Fotos, Grundrisse und Pläne verlassen das Gerät nicht.

## Starten

```bash
npm install
npm run dev        # Entwicklungsserver auf http://localhost:5173
npm run build      # fertige App in dist/
npm run preview    # gebaute App ansehen (Port 4173)
npm test           # Tests der Rechenlogik
```

Zum Weitergeben genügt der Inhalt von `dist/` auf einem beliebigen Webspace – es braucht
kein Backend.

## Was die App kann

**Assistent in drei Schritten** („Neues Planen“): Grundriss-Foto/Scan/PDF (auch direkt mit
der Kamera) → Quadratmeter und Räume → Prüfen und übernehmen.

**Drei Wege zum Grundriss**

| Weg | Eingabe | Ergebnis |
| --- | --- | --- |
| Automatische Erkennung | Foto, Scan oder erste PDF-Seite + Wohnfläche | Räume aus Linien und Wandzügen, Türen/Fenster aus Wandlücken, Maßstab über die m² |
| Raumtabelle | Länge × Breite oder m² je Raum, per Hand, aus CSV oder per Texterkennung (OCR) aus dem Foto | maßstäblicher Entwurf aus den eingetragenen Räumen |
| Nur Gesamtfläche | eine Zahl | sinnvoll aufgeteilter Entwurf, exakt auf die m² skaliert |

**Bearbeiten**

- Wände ziehen: Nachbarräume wandern mit, damit keine Lücken entstehen
- Räume anlegen, umbenennen, löschen; Maße im Panel oder per Griff
- Türen und Fenster setzen, Wand, Breite, Abstand, Anschlagseite und Öffnungsrichtung wählen
- 23 Möbelstücke aus dem Katalog einfügen, verschieben, drehen (90° / 15°), in der Größe anpassen
- Prüfung auf Kollisionen, Überstand über die Wand und blockierte Türbereiche
- Maßband (zwei Punkte antippen), Maßketten, Raster 1–50 cm, Zoom und Einpassen
- Rückgängig/Wiederholen, Tastenkürzel (Entf, R, M, Strg+Z, Strg+S, Esc)
- Wohnungen speichern, wechseln, löschen; Import/Export als JSON

**3D-Modell**: Wände mit Oberkante, Böden, Öffnungen, Möbel, Raumnamen, Wandhöhe
umschaltbar, frei drehbar (three.js).

**Ausgabe**: PNG, PDF/Druck, CSV der Wohnflächenberechnung, JSON-Sicherung.

## Wohnfläche

Die Fläche wird nach Wohnflächenverordnung gerechnet: Balkon, Loggia und Terrasse zählen
zur Hälfte (§ 3 Abs. 3 WoFlV). Die Anzeige oben und die Raumliste zeigen deshalb zwei
Zahlen – die reine Grundfläche je Raum und die anrechenbare Wohnfläche.

## Datenschutz

Bilderkennung (Linien, Räume, Öffnungen), Texterkennung (tesseract.js) und PDF-Anzeige
(pdf.js) laufen im Browser. Es gibt keinen Upload und keine Serververbindung. Gespeichert
wird im `localStorage` des Browsers; Sicherungen entstehen nur über „JSON herunterladen“.

## Aufbau

```
index.html              Oberfläche (Werkzeugleiste, 2D/3D, Seitenleiste, Assistent)
src/main.js             Verdrahtung von Zustand, Ansichten, Assistent, Export
src/model.js            reine Rechenlogik: Flächen, Wandabschnitte, Öffnungen, Entwurf aus m²
src/moves.js            Zustand mit Rückgängig, Wandverschieben, Laden/Speichern
src/furniture.js        Möbelkatalog, Platzierung, Kollisions- und Abstandsprüfung
src/floorplanDetect.js  Grundriss-Erkennung aus einem Foto (Graustufen, Linien, Rasterzellen)
src/areaTable.js        Raumtabelle aus OCR-Text und CSV lesen
src/plan2d.js           SVG-Zeichnung des Plans, Zeiger-Interaktion, Maßband
src/view3d.js           three.js-Modell der Wohnung
src/storage.js          Projekte im localStorage, JSON-Export
src/export.js           PNG, PDF/Druck, CSV
src/styles.css          Gestaltung inkl. Mobilansicht und Druck
test/                   Tests für Modell, Flächenberechnung und Wandlogik
```

Die Module `model`, `moves`, `furniture`, `areaTable` und `floorplanDetect` arbeiten ohne
DOM und sind deshalb direkt mit `node --test` geprüft.

## Grenzen

- Die Foto-Erkennung arbeitet mit Linienprofilen und Rasterzellen. Saubere, gerade Scans
  funktionieren gut; schiefe Handyfotos, Möbelsymbole und Schraffuren führen zu Räumen,
  die von Hand nachgezogen werden müssen – dafür ist der Plan danach frei bearbeitbar.
- Schräge Wände und runde Räume werden als Rechtecke angenähert.
- Die Texterkennung lädt beim ersten Mal das deutsche Sprachpaket nach (rund 15 MB) und
  braucht dafür eine Internetverbindung; ohne Netz lassen sich die Werte von Hand eintragen.

## Lizenz

MIT
