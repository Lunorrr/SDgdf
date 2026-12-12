async (page) => {
  // === PART A: Verify & capture AI (instant) + Chatroom (live signed-up messages) at 1440x900 ===
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('h1:has-text("Lux Unblocker")', { timeout: 15000 });

  // A1. Lux AI live instant reply screenshot
  await page.getByRole('button', { name: 'AI', exact: true }).click();
  await page.waitForSelector('textarea[placeholder*="Message Lux AI"]', { timeout: 10000 });
  const aiBox = page.locator('textarea[placeholder*="Message Lux AI"]');
  await aiBox.fill('Give me 3 quick tips for playing Grand Theft Auto 3 inside Lux Unblocker.');
  await page.getByRole('button', { name: 'Send prompt' }).click();
  await page.waitForSelector(
    'section[aria-label="Lux AI Workspace"] button:has-text("Copy"), section[aria-label="Lux AI Workspace"] [role="alert"]',
    { timeout: 25000 }
  );
  await page.waitForTimeout(500);
  await page.screenshot({
    path: '.aistudio/artifacts/computer_use/promo_ai.png',
    animations: 'disabled',
    timeout: 15000,
  });

  // A2. Live Chatroom Sign Up + grouped messages screenshot
  await page.getByRole('button', { name: 'Chat', exact: true }).click();
  await page.waitForSelector('[data-testid="chat-message-feed"]', { timeout: 10000 });
  const signUpTab = page.getByRole('tab', { name: 'Sign Up' });
  if (await signUpTab.isVisible().catch(() => false)) {
    await signUpTab.click();
    const uname = `lux_${Date.now().toString().slice(-5)}`;
    await page.locator('#chat-auth-username').fill(uname);
    await page.locator('#chat-auth-password').fill('luxpass123');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await page.waitForSelector('#chat-message-input', { timeout: 15000 }).catch(() => {});
  }
  const msgInput = page.locator('#chat-message-input');
  if (await msgInput.isVisible().catch(() => false)) {
    await msgInput.fill('Lux Unblocker Beta is insane — GTA 3 + TikTok + Win11 VM all working!');
    await msgInput.press('Enter');
    await page.waitForTimeout(2400);
    await msgInput.fill('Just watched Charge (2022) in Free Cinema too 🔥');
    await msgInput.press('Enter');
    await page.waitForTimeout(1200);
  }
  await page.screenshot({
    path: '.aistudio/artifacts/computer_use/promo_chatroom.png',
    animations: 'disabled',
    timeout: 15000,
  });

  // === PART B: Vertical 9:16 TikTok Promo Video Recording (540x960 @ 60fps) ===
  await page.setViewportSize({ width: 540, height: 960 });
  await page.getByRole('button', { name: 'Lux Unblocker Home' }).click();
  await page.waitForSelector('h1:has-text("Lux Unblocker")', { timeout: 10000 });
  await page.waitForTimeout(500);

  await page.screencast.start({
    path: '.aistudio/artifacts/computer_use/lux_unblocker_tiktok_promo.webm',
    size: { width: 540, height: 960 },
    fps: 60,
  });

  await page.screencast.showActions({
    duration: 420,
    style: {
      point: 'width: 18px; height: 18px; border-radius: 50%; background: rgba(255,255,255,0.88); box-shadow: 0 0 18px rgba(255,255,255,0.9)',
      title: 'display: none',
    },
  });

  // 1. Opening Hook Chapter
  await page.screencast.showChapter('LUX UNBLOCKER · BETA', {
    description: 'Free & unblocked everywhere. Coming soon.',
    duration: 1800,
  });

  const banner1 = await page.screencast.showOverlay(`
    <div style="position:absolute;top:66px;left:16px;right:16px;display:flex;justify-content:center;">
      <div style="background:rgba(10,10,14,0.88);border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(12px);border-radius:14px;padding:10px 16px;text-align:center;color:#F4F4F6;font-family:system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,0.6);">
        <div style="font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#A1A1AA;font-weight:700;">BETA · COMING SOON</div>
        <div style="font-size:16px;font-weight:800;margin-top:2px;letter-spacing:-0.02em;">Free &amp; Unblocked Everywhere</div>
      </div>
    </div>
  `);

  // Animate mouse across interactive backdrop
  await page.mouse.move(140, 260, { steps: 14 });
  await page.mouse.move(400, 320, { steps: 18 });
  await page.mouse.down();
  await page.mouse.move(270, 240, { steps: 14 });
  await page.mouse.up();
  await page.waitForTimeout(1600);
  await banner1.dispose();

  // 2. Play GTA 3 & 898+ Games
  await page.screencast.showChapter('PLAY GTA 3 & 898+ GAMES', {
    description: 'Instant browser ports with zero downloads.',
    duration: 1500,
  });
  const banner2 = await page.screencast.showOverlay(`
    <div style="position:absolute;bottom:56px;left:16px;right:16px;display:flex;justify-content:center;">
      <div style="background:rgba(10,10,14,0.9);border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(12px);border-radius:14px;padding:10px 16px;text-align:center;color:#F4F4F6;font-family:system-ui,sans-serif;">
        <div style="font-size:15px;font-weight:800;">Play Grand Theft Auto 3 + 898 Games</div>
        <div style="font-size:11px;color:#A1A1AA;margin-top:2px;">Direct in-browser ports · 100% Free</div>
      </div>
    </div>
  `);
  await page.getByRole('button', { name: 'Games', exact: true }).click();
  await page.waitForSelector('input[placeholder*="games"]', { timeout: 10000 });
  await page.waitForTimeout(900);
  await page.locator('input[placeholder*="games"]').click();
  await page.locator('input[placeholder*="games"]').pressSequentially('Grand Theft Auto', { delay: 45 });
  await page.waitForTimeout(1400);
  await banner2.dispose();

  // 3. Watch TikTok Unblocked
  await page.getByRole('button', { name: 'Lux Unblocker Home' }).click();
  await page.waitForSelector('button:has-text("TikTok")', { timeout: 10000 });
  await page.screencast.showChapter('WATCH TIKTOK UNBLOCKED', {
    description: 'Built-in stealth gateway routes feeds smoothly.',
    duration: 1500,
  });
  const banner3 = await page.screencast.showOverlay(`
    <div style="position:absolute;bottom:56px;left:16px;right:16px;display:flex;justify-content:center;">
      <div style="background:rgba(10,10,14,0.9);border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(12px);border-radius:14px;padding:10px 16px;text-align:center;color:#F4F4F6;font-family:system-ui,sans-serif;">
        <div style="font-size:15px;font-weight:800;">Watch TikTok Inside Lux Browser</div>
        <div style="font-size:11px;color:#A1A1AA;margin-top:2px;">Live gateway proxy · Zero blocks</div>
      </div>
    </div>
  `);
  await page.locator('button:has-text("TikTok")').click();
  await page.waitForTimeout(4200);
  await banner3.dispose();

  // 4. Windows 11 Cloud VM
  await page.getByRole('button', { name: 'Lux Unblocker Home' }).click();
  await page.waitForSelector('button:has-text("Windows 11 Cloud VM")', { timeout: 10000 });
  await page.screencast.showChapter('WINDOWS 11 CLOUD VM', {
    description: 'Roblox cloud GPUs, v86 x86 VM & GTA 3 desktop hub.',
    duration: 1600,
  });
  const banner4 = await page.screencast.showOverlay(`
    <div style="position:absolute;bottom:56px;left:16px;right:16px;display:flex;justify-content:center;">
      <div style="background:rgba(10,10,14,0.9);border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(12px);border-radius:14px;padding:10px 16px;text-align:center;color:#F4F4F6;font-family:system-ui,sans-serif;">
        <div style="font-size:15px;font-weight:800;">Free Windows 11 Cloud VM</div>
        <div style="font-size:11px;color:#A1A1AA;margin-top:2px;">Roblox Cloud Node · GeForce Now · v86 x86 VM</div>
      </div>
    </div>
  `);
  await page.locator('button:has-text("Windows 11 Cloud VM")').click();
  await page.waitForSelector('text=Windows 11 Cloud VM', { timeout: 10000 });
  await page.waitForTimeout(1600);
  const startBtn = page.getByRole('button', { name: 'Toggle Windows Start Menu' });
  if (await startBtn.isVisible().catch(() => false)) {
    await startBtn.click();
    await page.waitForTimeout(900);
    await startBtn.click();
  }
  await banner4.dispose();

  // 5. Modern Movies + Instant Lux AI + Live Chat
  await page.screencast.showChapter('MOVIES · LUX AI · CHAT', {
    description: 'Modern 2023–2008 free cinema, Gemini AI & live rooms.',
    duration: 1500,
  });
  const banner5 = await page.screencast.showOverlay(`
    <div style="position:absolute;bottom:56px;left:16px;right:16px;display:flex;justify-content:center;">
      <div style="background:rgba(10,10,14,0.9);border:1px solid rgba(255,255,255,0.2);backdrop-filter:blur(12px);border-radius:14px;padding:10px 16px;text-align:center;color:#F4F4F6;font-family:system-ui,sans-serif;">
        <div style="font-size:15px;font-weight:800;">Modern Free Cinema + Instant Lux AI</div>
        <div style="font-size:11px;color:#A1A1AA;margin-top:2px;">Wing It! (2023) · Charge (2022) · Sprite Fright (2021)</div>
      </div>
    </div>
  `);
  await page.getByRole('button', { name: 'Movies', exact: true }).click();
  await page.waitForTimeout(1800);
  await page.getByRole('button', { name: 'AI', exact: true }).click();
  await page.waitForTimeout(1300);
  await banner5.dispose();

  // 6. Outro Chapter
  await page.getByRole('button', { name: 'Lux Unblocker Home' }).click();
  await page.waitForTimeout(500);
  await page.screencast.showChapter('LUX UNBLOCKER · BETA SOON', {
    description: 'Free & Unblocked Everywhere — Games, GTA 3, TikTok, Win11 VM & AI.',
    duration: 2100,
  });

  await page.screencast.stop();
  console.log('PROMO_VIDEO_SAVED');
}
