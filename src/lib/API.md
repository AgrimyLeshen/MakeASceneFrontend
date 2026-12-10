# API-Struktur

Diese Datei ist der Einstiegspunkt für Backend-Aufrufe und lokale Next.js-API-Routen.

## Zuständigkeiten

| Datei | Aufgabe | Wann hier etwas ergänzen? |
|---|---|---|
| `apiClient.ts` | Zentrale Backend-URL (`API_URL`, sonst MakeAScene-Default), Query-Serialisierung, `apiFetch` für rohe Responses, `apiJson<T>` für JSON und `ApiError`. Array-Parameter werden wiederholt, `false` wird als `false` übertragen. | Nur wenn sich der gemeinsame HTTP-Transport oder das URL-/Query-Verhalten ändert. Keine einzelnen Endpunkte hier sammeln. |
| `authedFetch.ts` | Server-only Auth-Transport: Access-Cookie lesen, `401` einmal erneuern und wiederholen. Refresh ist standardmäßig aus (`canRefresh: false`), damit Server Components keine Cookies verändern; authenticated Requests sind `no-store`. | Für neue geschützte Backend-GETs und -Mutationen diesen Wrapper verwenden. `canRefresh: true` nur aus Server Actions oder Route Handlers, die Cookies ändern dürfen. |
| `SearchAPI.ts` | Suchdomäne: Query-Parsing, Events/Initiativen/Tags suchen, API-Daten in UI-Modelle umwandeln. `searchTags` und `findTags` verwenden dieselbe `tagSearchParams`-Normalisierung. | Neue Suchfunktionen und Such-Query-Verträge gehören hierher. Neue öffentliche Suche mit `apiJson` aufrufen. |
| `userData.ts` | Server-only, request-gecachte Reads für Nutzer-Abos, Filterpools und Initiativen; `app/layout.tsx` lädt die benötigten Startdaten. Gemeinsame Nutzerlisten teilen ihre JSON-Requests über `getUserJson`. | Neue lesende Nutzer-API-Funktion hier ergänzen und über `authedFetch` aufrufen. |
| `userActions.ts` | Server Actions für Nutzer-Mutationen: Abos sowie Filter abonnieren/blockieren. Validiert Eingaben und nutzt `authedFetch`. | Neue eingeloggte Mutation als Action hier ergänzen; Eingaben validieren und ein strukturiertes Ergebnis zurückgeben. |
| `tokens.ts` / `session.ts` | JWT-Ablauf, Cookie-Optionen, Refresh-Token-Austausch und serverseitiger Cookie-Zugriff. Der Refresh-Aufruf nutzt `apiFetch`. | Nur Änderungen am Session-/Cookie-Verhalten. Keine zweite Auth- oder Token-Refresh-Implementierung anlegen. |
| `proxy.ts` | Prüft/erneuert Tokens in der NextResponse, bevor das Root-Layout benutzerspezifische Daten liest. Matcher decken auch `/` und `/organizer` ab. | Wenn eine neue Route vor dem Rendern refreshed werden muss, Matcher ergänzen. Server Components selbst dürfen Cookies nicht setzen/löschen. |
| `Search.ts` | Typen für Suchergebnisse und UI-Modelle. | Gemeinsame Suchtypen ergänzen; keine separate Typdatei pro Anfrage anlegen. |
| `app/api/filter-search/route.ts` | Same-origin-BFF für die Filter-Autocomplete-Suche (`kind=tags|locations|names`). Begrenzt/validiert Eingaben und delegiert an Suchfunktionen bzw. `apiJson`. | Browser benötigt einen lokalen Handler, etwa für Autocomplete oder eine Antwort-Transformation? Handler unter `src/app/api/<name>/route.ts` ergänzen und die Domänenlogik in `src/lib` lassen. |
| `app/api/auth/refresh/route.ts` | Lokaler Session-Refresh/Logout-Endpunkt: Cookies aktualisieren und zurück zur angeforderten Seite leiten. | Nur für den Browser-Redirect-/Cookie-Refresh-Flow. |

## Bestehende Datenflüsse

### Tags-Suchseite

`/search/tags` → `parseSearchParams` → `searchTags` in `SearchAPI.ts` → `apiJson("/tags", …)` → Backend `GET /v1/tags`.

### Filter-Autocomplete

`FilterSearch.tsx` → same-origin `GET /api/filter-search?kind=tags&q=…` → `app/api/filter-search/route.ts` → `findTags` in `SearchAPI.ts` → derselbe `tagSearchParams`-Helper und `apiJson("/tags", …)` wie die Tags-Suchseite. Der lokale Parameter heißt `q`; der Backend-Parameter heißt `query`. Ein führendes `#` wird entfernt, Whitespace getrimmt und `autocomplete=false` bei nichtleerem Suchtext mitgesendet.

### Nutzer-/Filterdaten

`app/layout.tsx` lädt Sessionstatus, Initiativen und Filterpools. Die Filterpools werden über `FilterDataProvider` an `FilterContent` gereicht. Lesezugriffe liegen in `userData.ts`; Änderungen laufen über `userActions.ts`.

### Session-Refresh und Cookie-Schreibrechte

Server Components wie `RootLayout` dürfen Cookies nur lesen. `hasValidSession()` ist deshalb read-only. `proxy.ts` erneuert bzw. löscht Cookies in der Response vor dem Rendern für die Root-Seite und Organizer-Routen. `authedFetch` refresht standardmäßig nicht; `canRefresh: true` ist nur in Server Actions oder Route Handlern zulässig. Wenn eine neue Seite Root-Layout-Nutzerdaten braucht, muss der Proxy-Matcher diese Route abdecken.

## Neue API-Anfrage hinzufügen

1. **Bestimme zuerst den Bereich:** öffentliche Suche → `SearchAPI.ts`; Nutzerdaten lesen → `userData.ts`; eingeloggte Änderung → `userActions.ts`.
2. **Nutze den vorhandenen Transport:** öffentliches JSON mit `apiJson<T>("/endpoint", params, options)`; rohe Response bzw. Status auswerten mit `apiFetch`; geschützte Anfrage mit `authedFetch`.
3. **Keine Backend-Basis-URL, `fetch`-JSON-Wrapper oder Token-Refresh-Logik duplizieren.** `API_URL` wird ausschließlich im `apiClient.ts` aufgelöst.
4. **Client darf keinen geschützten Backend-Aufruf direkt machen.** Für Browser-Autocomplete einen same-origin Handler in `src/app/api/<name>/route.ts` anlegen; dort validieren/begrenzen und an die bestehende Domänenfunktion delegieren.
5. **Cache bewusst wählen:** öffentliche, stabile Reads können `next.revalidate` setzen; Nutzerrequests und Mutationen laufen über `authedFetch` ohne Cache.
6. **Query-Verträge gemeinsam halten:** Wenn eine neue UI denselben Backend-Endpunkt nutzt, soll sie den vorhandenen Query-Builder der Domäne verwenden statt `q`/`query` oder Boolean-Parameter separat nachzubauen.

`src/lib/route.ts` ist kein Next.js-API-Endpunkt. Neue Route Handler gehören immer in `src/app/api/<route>/route.ts`.
