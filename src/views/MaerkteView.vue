<script setup>
import { RouterLink } from 'vue-router'
import { anzahlProdukte, listen } from '../data/store'
</script>

<template>
  <RouterLink to="/" class="zurueck">← Hauptmenü</RouterLink>
  <h1>Märkte</h1>
  <p class="gedimmt">Wähle eine Liste, um ihre Produkte nach Markt sortiert zu sehen.</p>

  <p v-if="listen.length === 0" class="gedimmt">
    Noch keine Einkaufslisten vorhanden. Lege zuerst unter <RouterLink to="/listen" class="link">Einkaufslisten</RouterLink> eine Liste an.
  </p>

  <ul class="karten">
    <li v-for="liste in listen" :key="liste.id" class="karte">
      <RouterLink :to="`/maerkte/${liste.id}`" class="karte-titel">
        {{ liste.name }}
        <span class="gedimmt">{{ anzahlProdukte(liste) }}</span>
      </RouterLink>
    </li>
  </ul>
</template>
