import { expect, test } from '@playwright/test'

test.describe('AI Support Ticket System E2E', () => {
  test('health endpoint reports OK in demo mode', async ({ request }) => {
    const res = await request.get('/api/health')
    expect(res.status()).toBe(200)
    const body = await res.json()
    expect(body.status).toBe('ok')
    expect(body.mode).toBe('demo')
  })

  test('unauthenticated users are redirected to /login', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
  })

  test('admin can complete full ticket lifecycle with AI analysis and delete', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Admin' }).click()
    await page.getByRole('button', { name: 'Iniciar sesión' }).click()

    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByText('Dashboard operativo')).toBeVisible()

    // Navigate to new ticket form
    await page.getByRole('link', { name: /Nuevo ticket/i }).click()
    await expect(page).toHaveURL(/\/dashboard\/tickets\/new$/)

    const title = 'Error crítico de cobro en suscripción anual'
    await page.getByPlaceholder(/No puedo acceder a mi factura/i).fill(title)
    await page
      .getByPlaceholder(/Describe el problema/i)
      .fill('El cobro de la factura anual falla con tarjeta rechazada desde ayer en producción.')
    await page.getByRole('button', { name: 'Alta' }).click()
    await page.getByRole('button', { name: 'Crear ticket' }).click()

    // AI analysis appears and redirects to ticket detail
    await expect(page.getByText('Análisis IA')).toBeVisible()
    await expect(page).toHaveURL(/\/dashboard\/tickets\/t-/, { timeout: 10_000 })
    await expect(page.getByRole('heading', { name: title })).toBeVisible()

    // Apply AI suggestion draft into comment form and submit without full reload
    await page.getByRole('button', { name: /Aplicar sugerencia IA/i }).click()
    await expect(page.getByPlaceholder(/Añade información adicional/i)).toHaveValue(/Plan de acción sugerido por IA/)
    await page.getByRole('button', { name: 'Enviar comentario' }).click()
    await expect(page.getByText('Comentario agregado correctamente.')).toBeVisible()
    await expect(page.getByText('Plan de acción sugerido por IA:')).toBeVisible()

    // Quick status transition
    await page.getByRole('button', { name: 'Marcar como en progreso' }).click()
    await expect(page.getByText('Ticket marcado en progreso.')).toBeVisible()

    // Delete ticket and verify redirect back to list
    await page.getByRole('button', { name: 'Eliminar ticket' }).click()
    await expect(page).toHaveURL(/\/dashboard\/tickets$/)
  })

  test('regular user is blocked from /dashboard/admin (RBAC)', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'User' }).click()
    await page.getByRole('button', { name: 'Iniciar sesión' }).click()

    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByRole('link', { name: /Admin/i })).toHaveCount(0)

    await page.goto('/dashboard/admin')
    await expect(page).toHaveURL(/\/unauthorized$/)
    await expect(page.getByText('Acceso denegado')).toBeVisible()
  })
})
