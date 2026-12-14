import { test, expect } from '@playwright/test';
import { PDFDocument } from 'pdf-lib';
import { readFile } from 'node:fs/promises';
import { questions, CONFIRMATION } from '../../shared/questionnaire';

for (const width of [390, 1440]) {
  test(`GitHub Pages exports responses locally at ${width}px`, async ({ page }, testInfo) => {
    const problems: string[] = [];
    page.on('pageerror', error => problems.push(error.message));
    page.on('request', request => {
      if (request.method() !== 'GET' || request.url().includes('/api/')) problems.push(request.method() + ' ' + request.url());
    });
    page.on('response', response => { if (response.status() >= 400) problems.push(response.url()); });
    await page.setViewportSize({ width, height: 900 });
    if (width === 390) {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'canShare', { value: () => true });
        Object.defineProperty(navigator, 'share', { value: async ({ files }: ShareData) => {
          document.body.dataset.shared = files?.[0]?.name + ' ' + files?.[0]?.type;
        } });
      });
    } else {
      await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
    }
    await page.goto('./');
    await expect(page.locator('.pdf-notice')).toBeVisible();
    await expect(page.locator('.question-section')).toHaveCount(12);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: testInfo.outputPath('form.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    for (const q of questions.filter(q => q.required)) {
      if (q.options) await page.locator('input[name="' + q.id + '"]').first().check();
      else await page.locator('#' + q.id).fill(q.id === 'email' ? 'test@example.com' : q.id === 'phone' ? '۰۹۱۲۳۴۵۶۷۸۹' : 'پاسخ آزمایشی');
    }
    await page.getByRole('button', { name: 'مرور و تأیید پاسخ‌ها' }).click();
    await page.getByLabel(CONFIRMATION).check();
    const download = page.waitForEvent('download', { timeout: 15000 });
    await page.getByRole('button', { name: 'تأیید و دانلود PDF' }).click();
    await expect(page.getByRole('status')).toContainText('فایل پاسخ‌ها آماده است', { timeout: 15000 });
    const file = await download;
    expect(file.suggestedFilename()).toBe('Nexora-Answers.pdf');
    const bytes = await readFile(await file.path());
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThan(1);
    await file.saveAs(testInfo.outputPath('answers.pdf'));
    const again = page.waitForEvent('download');
    await page.getByRole('link', { name: /دانلود دوباره/ }).click();
    expect((await readFile(await (await again).path())).equals(bytes)).toBe(true);
    if (width === 390) {
      await page.getByRole('button', { name: 'اشتراک‌گذاری PDF' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-shared', 'Nexora-Answers.pdf application/pdf');
    } else {
      await expect(page.getByText(/در پیام‌رسان یا ایمیل پیوست کنید/)).toBeVisible();
    }
    await page.screenshot({ path: testInfo.outputPath('complete.png') });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'ویرایش پاسخ‌ها' }).click();
    await expect(page.locator('#company')).toHaveValue('پاسخ آزمایشی');
    expect(problems).toEqual([]);
  });
}
