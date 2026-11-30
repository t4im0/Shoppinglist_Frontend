<script setup>
import { RouterLink } from 'vue-router'
import { angemeldet, anmelden } from '../auth/okta'
</script>

<template>
  <template v-if="!angemeldet">
    <h1>Willkommen</h1>
    <p>Plane deine Einkäufe mit eigenen Einkaufslisten:</p>
    <ul class="funktionen">
      <li>📝 Listen anlegen und Produkte mit Menge, Markt und Notiz eintragen</li>
      <li>✅ Beim Einkaufen Produkte abhaken, suchen und filtern</li>
      <li>🏪 Produkte nach Markt sortiert ansehen</li>
      <li>👥 Listen per Einladungslink mit anderen teilen</li>
    </ul>
    <p class="gedimmt">Deine Listen werden in deinem Konto gespeichert. Die Anmeldung läuft über Okta.</p>
    <button class="primaer" @click="anmelden()">Anmelden</button>
  </template>
  <template v-else>
    <h1>Hauptmenü</h1>
    <nav class="menue">
      <RouterLink to="/listen" class="menue-kachel">
        <span class="menue-icon">📝</span>
        <strong>Einkaufslisten</strong>
        <span class="gedimmt">Listen anlegen, Produkte eintragen und Listen teilen</span>
      </RouterLink>
      <RouterLink to="/maerkte" class="menue-kachel">
        <span class="menue-icon">🏪</span>
        <strong>Märkte</strong>
        <span class="gedimmt">Produkte einer Liste nach Markt sortiert ansehen</span>
      </RouterLink>
    </nav>
  </template>
</template>
