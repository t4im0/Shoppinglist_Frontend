# Frontend (Vue.js)

Vue-3-App mit Vite und Vue Router für die Einkaufsliste. Live: https://shoppinglist-frontend-todc.onrender.com

## Starten

```sh
npm install
npm run dev
```

Danach im Browser http://localhost:5173 öffnen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/router/index.js` | Routen der Seiten |
| `src/views/HomeView.vue` | Hauptmenü mit „Einkaufslisten“ und „Märkte“ |
| `src/views/ListenView.vue` | Listen anlegen, umbenennen, löschen |
| `src/views/ListeDetailView.vue` | Produkte einer Liste, Button „+ Produkt“ |
| `src/components/ProduktDialog.vue` | Pop-up zum Hinzufügen (Name, Menge, Markt, Notiz) |
| `src/views/MaerkteView.vue` | Auswahl einer Liste für die Markt-Ansicht |
| `src/views/MarktAnsichtView.vue` | Produkte nach Markt gruppiert, „Ohne Markt“ am Ende |
| `src/data/store.js` | Gemeinsamer Zustand und Hilfsfunktionen |

| `src/components/TeilenDialog.vue` | Einladungslink erstellen, kopieren, widerrufen; Mitglieder |
| `src/views/EinladungView.vue` | Einladung ansehen und Liste beitreten |

Alle Daten werden über die REST-Schnittstelle des Backends in der Datenbank gespeichert. Anmeldung über Okta.

## Tests

```sh
npm test
```

Die Tests liegen in `tests/` (Vitest, @vue/test-utils, jsdom). Okta und axios werden gemockt, es braucht also weder Backend noch Login.
Bei jedem Push laufen Tests und Build automatisch über GitHub Actions (`.github/workflows/frontend-tests.yml`).
