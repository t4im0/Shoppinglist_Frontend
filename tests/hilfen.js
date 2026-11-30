import { createMemoryHistory, createRouter } from 'vue-router'

// Kleiner Router nur für die Tests, ohne Okta-Weiterleitung
export async function testRouter(pfad = '/') {
  const leer = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: leer },
      { path: '/listen', component: leer },
      { path: '/listen/:id', component: leer },
    ],
  })
  router.push(pfad)
  await router.isReady()
  return router
}
