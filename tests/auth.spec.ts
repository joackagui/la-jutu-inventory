import { expect, test } from '@playwright/test'
import { login } from './helpers'

test('login: wrong password explains what to do, right one opens the inventory', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login/)
  await page.locator('input[type=email]').fill(process.env.TEST_USER_EMAIL!)
  await page.locator('input[type=password]').fill('not-the-password')
  await page.locator('button[type=submit]').click()
  await expect(page.getByText('El correo o la contraseña no coinciden')).toBeVisible()

  await login(page)
  await expect(page.getByText('Hola, Prueba')).toBeVisible()
})
