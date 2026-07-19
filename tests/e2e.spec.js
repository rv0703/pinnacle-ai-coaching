const { test, expect } = require('@playwright/test');

test.describe('AI Coaching Centre Management System', () => {
  test('Admin can log in and mark attendance', async ({ page }) => {
    // Navigate to the app
    await page.goto('http://localhost:5173/login'); // Vite default port

    // Login as Admin
    await page.fill('input[type="email"]', 'admin@coaching.com');
    await page.fill('input[type="password"]', 'adminpassword');
    await page.click('button[type="submit"]');

    // Should redirect to Admin Dashboard
    await expect(page).toHaveURL(/.*admin/);
    await expect(page.locator('h1')).toContainText('AdminPro');

    // Click "Mark Present" for the first student
    const markPresentBtn = page.locator('button:has-text("Mark Present")').first();
    
    // Intercept the alert and click okay
    page.on('dialog', dialog => dialog.accept());
    await markPresentBtn.click();
    
    // Log out
    await page.click('button:has-text("Logout")');
    await expect(page).toHaveURL(/.*login/);
  });

  test('Student can log in, view dashboard and use AI tutor', async ({ page }) => {
    await page.goto('http://localhost:5173/login');

    // Login as Student 1
    await page.fill('input[type="email"]', 'student1@test.com');
    await page.fill('input[type="password"]', 'password');
    await page.click('button[type="submit"]');

    // Should redirect to StudentPro
    await expect(page).toHaveURL(/.*student/);
    await expect(page.locator('h1')).toContainText('StudentPro');

    // Verify sections exist
    await expect(page.locator('h3', { hasText: 'Attendance' })).toBeVisible();
    await expect(page.locator('h3', { hasText: 'Fee Status' })).toBeVisible();

    // Use AI Tutor
    await page.click('button:has-text("Launch AI Tutor")');
    await expect(page.locator('h3', { hasText: 'AI Tutor' })).toBeVisible();

    await page.fill('input[placeholder="Ask anything..."]', 'What is my schedule?');
    await page.click('button[type="submit"]');

    // Verify AI response
    await expect(page.locator('text="You can view your schedule in the student portal dashboard!"')).toBeVisible();

    // Close AI Tutor
    await page.getByLabel('Close').click();

    // Log out
    await page.click('button:has-text("Logout")');
    await expect(page).toHaveURL(/.*login/);
  });
});
