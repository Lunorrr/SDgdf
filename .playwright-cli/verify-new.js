async (page) => {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1:has-text("Lux Unblocker")', { timeout: 15000 });
  await page.waitForTimeout(1600);

  // 1. Fresh Home Hero
  await page.screenshot({
    path: '.aistudio/artifacts/computer_use/promo_home.png',
    animations: 'disabled',
    timeout: 15000,
  });

  // 2. Scroll down to Handcrafted Bento Showcase
  await page.evaluate(() => window.scrollTo(0, 820));
  await page.waitForTimeout(800);
  await page.screenshot({
    path: '.aistudio/artifacts/computer_use/promo_bento.png',
    animations: 'disabled',
    timeout: 15000,
  });

  // 3. Open Ctrl+K Command Palette
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.keyboard.press('Control+k');
  await page.waitForSelector('[aria-label="Lux Command Palette"]', { timeout: 8000 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: '.aistudio/artifacts/computer_use/promo_cmdk.png',
    animations: 'disabled',
    timeout: 15000,
  });
  await page.keyboard.press('Escape');

  // 4. Open Full Windows 11 Cloud OS & open multiple windows cleanly
  await page.locator('button:has-text("Windows 11 Cloud OS")').first().click();
  await page.waitForSelector('section[aria-label="Windows 11 Cloud VM Workspace"]', { timeout: 10000 });
  await page.waitForTimeout(900);

  // Open PowerShell & Task Manager alongside Cloud Hub so multi-window OS shines!
  await page.getByRole('button', { name: 'Taskbar Windows PowerShell' }).click();
  await page.waitForTimeout(350);
  const psInput = page.locator('input[aria-label="Windows PowerShell command input"]');
  await psInput.fill('systeminfo');
  await psInput.press('Enter');
  await page.waitForTimeout(350);
  await psInput.fill('dir');
  await psInput.press('Enter');
  await page.waitForTimeout(450);

  await page.getByRole('button', { name: 'Taskbar File Explorer' }).click();
  await page.waitForTimeout(500);

  await page.getByRole('button', { name: 'Taskbar Task Manager' }).click();
  await page.waitForTimeout(600);

  // Bring Start Menu briefly? No, keep clean multi-window view for Win11 shot!
  await page.screenshot({
    path: '.aistudio/artifacts/computer_use/promo_win11_vm.png',
    animations: 'disabled',
    timeout: 15000,
  });

  // Also test Start Menu & Quick Settings interaction
  await page.getByRole('button', { name: 'Toggle Windows Start Menu' }).click();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: '.playwright-cli/win11-start-check.png',
    animations: 'disabled',
    timeout: 15000,
  });

  console.log('CONSOLE_ERRORS_COUNT:', errors.length);
  if (errors.length) console.log('CONSOLE_ERRORS:', JSON.stringify(errors.slice(0, 8)));
}
