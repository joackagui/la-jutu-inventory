import { expect, test } from '@playwright/test'
import { EXAMPLE_SETTINGS, login, mockSettings } from './helpers'

test('incomplete business data sends the owner to "Datos de tu negocio" once', async ({ page }) => {
  const row = await mockSettings(page, { ...EXAMPLE_SETTINGS, owner_name: null, whatsapp: '', delivery_points: [] })
  await login(page, '/setup')
  await expect(page.getByRole('heading', { name: 'Datos de tu negocio' })).toBeVisible()

  // Wrong data is explained, not saved.
  await page.getByLabel('Tu WhatsApp').fill('123')
  await page.getByRole('button', { name: 'Guardar y empezar' }).click()
  await expect(page.getByText('Escribe tu nombre')).toBeVisible()
  await expect(page.getByText('Escribe tu número de celular de 8 números')).toBeVisible()
  await expect(page.getByText('Escribe al menos un punto de entrega')).toBeVisible()

  await page.getByLabel('Tu nombre').fill('Ana')
  await page.getByLabel('Tu WhatsApp').fill('7000 0000')
  await page.getByLabel('Punto 1').fill('Punto de entrega 1')
  await page.getByRole('button', { name: 'Guardar y empezar' }).click()
  await expect(page).toHaveURL('/')
  expect(row).toMatchObject({ owner_name: 'Ana', whatsapp: '59170000000', delivery_points: ['Punto de entrega 1'], catalog_message: null })

  // Complete now: it doesn't come back.
  await page.goto('/catalog')
  await expect(page).toHaveURL('/catalog')
})
