import { preferences } from "./preferences";
import i18next from "i18next";
const rows = `My CVs|Meine Lebensläufe|Moje životopisy
Workspace|Arbeitsbereich|Pracovní prostor
CV sections|Abschnitte|Sekce životopisu
Personal details|Persönliche Daten|Osobní údaje
Profile|Kurzprofil|Profesní profil
Experience|Berufserfahrung|Pracovní zkušenosti
Education|Ausbildung|Vzdělání
Skills|Kenntnisse|Dovednosti
Languages|Sprachkenntnisse|Jazyky
Projects|Projekte|Projekty
Certifications|Zertifikate|Certifikace
Add section|Abschnitt hinzufügen|Přidat sekci
Settings|Einstellungen|Nastavení
Privacy & storage|Datenschutz & Speicher|Soukromí a úložiště
Local workspace|Lokaler Arbeitsbereich|Místní pracovní prostor
Your data stays on this device.|Ihre Daten bleiben auf diesem Gerät.|Vaše data zůstávají na tomto zařízení.
CV editor|Lebenslaufeditor|Editor životopisu
Saved locally|Lokal gespeichert|Uloženo místně
Export|Exportieren|Exportovat
Edit content|Inhalt bearbeiten|Upravit obsah
Design|Design|Vzhled
Live preview|Live-Vorschau|Živý náhled
Your name, professional title, and contact information.|Ihr Name, Ihre Berufsbezeichnung und Ihre Kontaktdaten.|Vaše jméno, profesní titul a kontaktní údaje.
Profile photo|Profilfoto|Profilová fotografie
Optional|Optional|Nepovinné
Upload photo|Foto hochladen|Nahrát fotografii
First name|Vorname|Jméno
Last name|Nachname|Příjmení
Professional title|Berufsbezeichnung|Profesní titul
Email address|E-Mail-Adresse|E-mailová adresa
Phone number|Telefonnummer|Telefonní číslo
Location|Wohnort|Bydliště
Website|Website|Webová stránka
Additional details|Weitere Angaben|Další údaje
Next section|Nächster Abschnitt|Další sekce
Template|Vorlage|Šablona
Content|Inhalt|Obsah
Section|Abschnitt|Sekce
New CV|Neuer Lebenslauf|Nový životopis
Example CV|Beispiel-Lebenslauf|Ukázkový životopis
Import JSON|JSON importieren|Importovat JSON
Export JSON|JSON exportieren|Exportovat JSON
Print / Save PDF|Drucken / PDF speichern|Tisk / Uložit PDF
Close|Schließen|Zavřít
Delete|Löschen|Odstranit
Duplicate|Duplizieren|Duplikovat
Rename|Umbenennen|Přejmenovat
Save|Speichern|Uložit
Add entry|Eintrag hinzufügen|Přidat položku
Section heading|Abschnittstitel|Název sekce
Show in CV|Im Lebenslauf anzeigen|Zobrazit v životopisu
Title|Titel|Název
Organization or subtitle|Organisation oder Untertitel|Organizace či podtitulek
Start|Beginn|Začátek
End|Ende|Konec
Ongoing|Laufend|Dosud
Description|Beschreibung|Popis
Link|Link|Odkaz
Interface language|Oberflächensprache|Jazyk rozhraní
Appearance|Darstellung|Vzhled aplikace
System|System|Systém
Light|Hell|Světlý
Dark|Dunkel|Tmavý
Language variants|Sprachversionen|Jazykové verze
Autosave|Automatisch speichern|Automatické ukládání
Offline ready|Offline bereit|Připraveno offline
Preparing offline access|Offline-Zugriff wird vorbereitet|Příprava offline přístupu
Temporary session|Temporäre Sitzung|Dočasná relace
Export all CVs|Alle Lebensläufe exportieren|Exportovat všechny životopisy
Delete all CVs|Alle Lebensläufe löschen|Odstranit všechny životopisy
Undo|Rückgängig|Zpět
Redo|Wiederholen|Znovu
Zoom in|Vergrößern|Přiblížit
Zoom out|Verkleinern|Oddálit
Fullscreen preview|Vollbildvorschau|Náhled na celou obrazovku
Manage sections|Abschnitte verwalten|Spravovat sekce
Move up|Nach oben|Posunout nahoru
Move down|Nach unten|Posunout dolů
Reset|Zurücksetzen|Obnovit
Font|Schriftart|Písmo
Font size|Schriftgröße|Velikost písma
Margins|Seitenränder|Okraje
Page size|Papierformat|Formát stránky
Accent color|Akzentfarbe|Barva zvýraznění
Spacing|Zeilenabstand|Řádkování
Availability|Verfügbarkeit|Dostupnost
Relocation|Umzugsbereitschaft|Ochota přestěhovat se
English|Englisch|Angličtina
German|Deutsch|Němčina
Czech|Tschechisch|Čeština
Open|Öffnen|Otevřít
Continue|Weiter|Pokračovat
Cancel|Abbrechen|Zrušit
Preview|Vorschau|Náhled
Editor|Editor|Editor
Present|Heute|Dosud
Use a valid HTTP or HTTPS address.|Geben Sie eine gültige HTTP- oder HTTPS-Adresse ein.|Zadejte platnou adresu HTTP nebo HTTPS.
Check the email address.|Prüfen Sie die E-Mail-Adresse.|Zkontrolujte e-mailovou adresu.
Contact information|Kontaktdaten|Kontaktní údaje
Content editor|Inhaltseditor|Editor obsahu
Customize|Anpassen|Přizpůsobit
Choose a template and customize your document.|Wählen Sie eine Vorlage und gestalten Sie Ihr Dokument.|Vyberte šablonu a upravte vzhled dokumentu.
Edit the content shown in this section.|Bearbeiten Sie die Inhalte dieses Abschnitts.|Upravte obsah této sekce.
Page 1 of 1|Seite 1 von 1|Strana 1 z 1
Multiple pages · check print preview|Mehrere Seiten · Druckvorschau prüfen|Více stran · zkontrolujte náhled tisku
Collapse navigation|Navigation einklappen|Sbalit navigaci
Navigation|Navigation|Navigace
Awards|Auszeichnungen|Ocenění
Publications|Publikationen|Publikace
Volunteering|Ehrenamt|Dobrovolnictví
Commercial projects|Kommerzielle Projekte|Komerční projekty
Open-source projects|Open-Source-Projekte|Open-source projekty
Custom section|Eigener Abschnitt|Vlastní sekce
Resume language|Dokumentsprache|Jazyk životopisu
Offline|Offline|Offline
Offline access|Offline-Zugriff|Přístup offline
CV data|Lebenslaufdaten|Data životopisů
Translation models|Übersetzungsmodelle|Překladové modely
External services|Externe Dienste|Externí služby
Off by default|Standardmäßig aus|Výchozí stav vypnuto
Browser storage can be cleared. Keep a JSON backup of your work.|Browserdaten können gelöscht werden. Sichern Sie Ihre Arbeit als JSON-Datei.|Data prohlížeče lze vymazat. Uchovejte si zálohu ve formátu JSON.
Choose a format for your CV.|Wählen Sie ein Format für Ihren Lebenslauf.|Vyberte formát životopisu.
Open the browser print dialog.|Druckdialog des Browsers öffnen.|Otevře dialog tisku v prohlížeči.
Download an editable backup.|Bearbeitbare Sicherung herunterladen.|Stáhne upravitelnou zálohu.
Header alignment|Kopfzeile ausrichten|Zarovnání záhlaví
Section spacing|Abschnittsabstand|Rozestup sekcí
Date alignment|Datumsausrichtung|Zarovnání dat
Date format|Datumsformat|Formát data
Dates|Datumsangaben|Období
Columns|Spalten|Sloupce
Section separators|Abschnittstrennlinien|Oddělovače sekcí
left|links|vlevo
right|rechts|vpravo
center|zentriert|na střed
one|eine|jeden
two|zwei|dva
range|Zeitraum|rozsah
start|Anfang|začátek
written|Monatsname|název měsíce
numeric|numerisch|číselný
original|Original|původní
Review each field before saving a separate language version.|Prüfen Sie jedes Feld, bevor Sie eine neue Sprachversion speichern.|Před uložením nové jazykové verze zkontrolujte každé pole.
Select fields|Felder auswählen|Vybrat pole
Choose individually|Einzeln auswählen|Vybrat jednotlivě
All eligible fields|Alle übersetzbaren Felder|Všechna přeložitelná pole
Review translation|Übersetzung prüfen|Zkontrolovat překlad
Saving…|Wird gespeichert…|Ukládání…
Import complete|Import abgeschlossen|Import dokončen
Install update|Update installieren|Nainstalovat aktualizaci
Remove offline files|Offline-Dateien entfernen|Odstranit offline soubory
Offline files removed|Offline-Dateien entfernt|Offline soubory byly odstraněny
Local CV data deleted|Lokale Daten gelöscht|Místní data byla odstraněna
Invalid file. Check its format and size.|Ungültige Datei. Prüfen Sie Format und Größe.|Neplatný soubor. Zkontrolujte formát a velikost.
Save failed · export a backup|Speichern fehlgeschlagen · Sicherung exportieren|Uložení selhalo · exportujte zálohu
Storage unavailable · export a backup|Speicher nicht verfügbar · Sicherung exportieren|Úložiště není dostupné · exportujte zálohu
Translation endpoint|Übersetzungsadresse|Adresa překladové služby
Send selected fields|Ausgewählte Felder senden|Odeslat vybraná pole
Selected original fields will leave this device. Review the text and endpoint before sending.|Ausgewählte Originaltexte verlassen dieses Gerät. Prüfen Sie vor dem Senden den Text und die Zieladresse.|Vybrané původní texty opustí toto zařízení. Před odesláním zkontrolujte text a cílovou adresu.
Machine translation requires human review.|Bitte prüfen Sie die maschinelle Übersetzung.|Strojový překlad je nutné zkontrolovat.
Translation failed. Your original is preserved.|Übersetzung fehlgeschlagen. Das Original bleibt erhalten.|Překlad se nezdařil. Originál byl zachován.
Select fields first.|Wählen Sie zuerst Felder aus.|Nejprve vyberte pole.
Encrypted backup|Verschlüsselte Sicherung|Šifrovaná záloha
Backup password|Sicherungspasswort|Heslo zálohy
Use at least 12 characters. Keep this password for recovery.|Verwenden Sie mindestens 12 Zeichen. Bewahren Sie das Passwort zur Wiederherstellung auf.|Použijte alespoň 12 znaků. Heslo si uschovejte pro obnovení zálohy.
Check the password and backup file.|Prüfen Sie Passwort und Sicherungsdatei.|Zkontrolujte heslo a soubor zálohy.
Delete this photo?|Foto löschen?|Odstranit fotografii?
`
  .split("\n")
  .map((r) => r.split("|"));
const dict = (n: number) => Object.fromEntries(rows.map((r) => [r[0], r[n]]));
export async function initLocale() {
  await i18next.init({
    lng: preferences.getItem("cv-ui") || "en",
    fallbackLng: "en",
    keySeparator: false,
    resources: {
      en: { translation: dict(0) },
      de: { translation: dict(1) },
      cs: { translation: dict(2) },
    },
    interpolation: { escapeValue: false },
  });
}
export const t = (key: string, lang?: string) =>
  String(i18next.t(key, { lng: lang }));
export async function setLocale(lang: string) {
  await i18next.changeLanguage(lang);
  preferences.setItem("cv-ui", lang);
  document.documentElement.lang = lang;
}
export const uiLang = () => i18next.language;
