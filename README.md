[README.md](https://github.com/user-attachments/files/35888886/README.md)
# Fit in... Swahili – interaktive Zusatzübungen

Selbstlernlehrgang in 40 Lektionen (A1–C1) von Ulrich Schmalz.

Die QR-Codes im PDF zeigen auf `https://ulrichschmalz-cloud.github.io/fit-in-swahili/lNN.html` (Lektionen) und `kN.html` (Klausuren).

## Veröffentlichen
1. Neues öffentliches Repository **fit-in-swahili** im Konto *ulrichschmalz-cloud* anlegen.
2. Alle Dateien dieses Ordners hochladen (Add file → Upload files).
3. Settings → Pages → Source: *Deploy from a branch*, Branch *main*, Ordner */ (root)* → Save.
4. Nach ein bis zwei Minuten ist die Seite unter der oben genannten Adresse erreichbar.

## Technik
- Reines HTML/JS, keine Server-Komponente; Fortschritt (Sterne) im localStorage des Geräts.
- Sprachausgabe über die Web Speech API mit Swahili-Stimmen (sw-TZ, sw-KE). Beste Qualität: Microsoft Edge (Rafiki, Zuri, Daudi, Rehema) und Chrome auf Android.
- Aufnahme über MediaRecorder (bleibt auf dem Gerät), Ausspracheprüfung über die Spracherkennung von Chrome/Edge (sw-TZ).
