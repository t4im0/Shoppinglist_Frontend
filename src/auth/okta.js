import { ref } from 'vue'
import { OktaAuth } from '@okta/okta-auth-js'

// Werte aus der Okta-Admin-Konsole, siehe .env.development
export const oktaAuth = new OktaAuth({
  issuer: import.meta.env.VITE_OKTA_ISSUER, // z. B. https://integrator-1234567.okta.com/oauth2/default
  clientId: import.meta.env.VITE_OKTA_CLIENT_ID,
  redirectUri: window.location.origin + '/login/callback',
  scopes: ['openid', 'profile', 'email'],
  pkce: true,
  // Als App vom Home-Bildschirm öffnet iOS die Okta-Anmeldung in einem eigenen Fenster.
  // Im localStorage bleiben PKCE-Daten und Tokens dabei sicher erhalten.
  storageManager: {
    token: { storageType: 'localStorage' },
    transaction: { storageType: 'localStorage' },
  },
  // Okta ruft das nach dem Login mit der ursprünglich angeforderten Seite auf.
  // Wir merken sie uns nur; die Weiterleitung übernimmt der Vue Router in LoginCallbackView.
  restoreOriginalUri: async (_oktaAuth, originalUri) => {
    zielNachLogin = originalUri
  },
})

let zielNachLogin = null

// Hauptmenü: Hier landet man nach dem Login, wenn man nicht von einer bestimmten Seite kam
export const HAUPTMENUE = '/'

// Nur Pfade innerhalb der App zulassen ("/listen/5"), sonst ins Hauptmenü
export function sicheresZiel(uri) {
  if (typeof uri !== 'string' || !uri.startsWith('/') || uri.startsWith('//')) return HAUPTMENUE
  return uri
}

// Wird auf /login/callback aufgerufen: tauscht den Code gegen Tokens und liefert die Seite,
// auf die es danach gehen soll. Wichtig: handleLoginRedirect erwartet als 2. Argument einen
// Pfad und keine Funktion, sonst landet der Quelltext der Funktion in der URL.
export async function loginAbschliessen() {
  zielNachLogin = null
  await oktaAuth.handleLoginRedirect()
  return sicheresZiel(zielNachLogin)
}

// Anmeldestatus für alle Komponenten
export const angemeldet = ref(false)
export const benutzer = ref(null) // { name, email, ... } aus dem ID-Token

oktaAuth.authStateManager.subscribe(async (authState) => {
  angemeldet.value = authState.isAuthenticated
  benutzer.value = authState.isAuthenticated ? await oktaAuth.getUser() : null
})

// Prüft beim Start, ob noch gültige Tokens im Browser liegen
export async function authStarten() {
  await oktaAuth.start()
  angemeldet.value = await oktaAuth.isAuthenticated()
}

// Der Anmelden-Button führt danach ins Hauptmenü. Der Router übergibt stattdessen die geschützte
// Seite, die aufgerufen wurde (z. B. einen Einladungslink), damit es nach dem Login dorthin zurückgeht.
export function anmelden(zielseite = HAUPTMENUE) {
  oktaAuth.setOriginalUri(zielseite)
  return oktaAuth.signInWithRedirect()
}

export function abmelden() {
  return oktaAuth.signOut({ postLogoutRedirectUri: window.location.origin + '/' })
}

// Wird für den Header "Authorization: Bearer ..." an das Backend gebraucht
export function accessToken() {
  return oktaAuth.getAccessToken()
}
