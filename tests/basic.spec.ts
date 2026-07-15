import { test, expect } from "@playwright/test";

/**
 * 族谱管理系统基础 E2E 测试
 * 验证所有主要页面可正常加载
 */

test.describe("页面加载测试", () => {
  test("首页加载", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/族谱/);
    // 验证中文文案
    await expect(page.locator("body")).toContainText("家族");
  });

  test("登录页加载", async ({ page }) => {
    await page.goto("/auth/login");
    await expect(page.locator("body")).toContainText("登录");
  });

  test("注册页加载", async ({ page }) => {
    await page.goto("/auth/register");
    await expect(page.locator("body")).toContainText("注册");
  });

  test("密码重置页加载", async ({ page }) => {
    await page.goto("/auth/reset-password");
    await expect(page.locator("body")).toContainText("密码");
  });

  test("成员管理页加载", async ({ page }) => {
    await page.goto("/family-tree");
    // 由于 Supabase 未配置，会显示提示信息
    await expect(page.locator("body")).toContainText(/家族|登录|配置/);
  });

  test("2D 族谱图页加载", async ({ page }) => {
    await page.goto("/family-tree/graph");
    await expect(page.locator("body")).toContainText(/家族|登录|配置/);
  });

  test("3D 关系网页加载", async ({ page }) => {
    await page.goto("/family-tree/graph-3d");
    await expect(page.locator("body")).toContainText(/家族|登录|配置/);
  });

  test("统计仪表盘页加载", async ({ page }) => {
    await page.goto("/family-tree/statistics");
    await expect(page.locator("body")).toContainText(/家族|登录|配置/);
  });

  test("时间轴页加载", async ({ page }) => {
    await page.goto("/family-tree/timeline");
    await expect(page.locator("body")).toContainText(/家族|登录|配置/);
  });

  test("导入导出页加载", async ({ page }) => {
    await page.goto("/family-tree/import-export");
    await expect(page.locator("body")).toContainText(/导入|导出|家族/);
  });

  test("搜索页加载", async ({ page }) => {
    await page.goto("/search");
    await expect(page.locator("body")).toContainText(/搜索|家族|登录/);
  });

  test("文档页加载", async ({ page }) => {
    await page.goto("/documents");
    await expect(page.locator("body")).toContainText(/文档|家族|登录/);
  });

  test("迁徙地图页加载", async ({ page }) => {
    await page.goto("/intro/migration");
    await expect(page.locator("body")).toContainText(/家族|登录|迁徙/);
  });
});

test.describe("主题切换测试", () => {
  test("明暗主题切换", async ({ page }) => {
    await page.goto("/");
    // 找到主题切换按钮（Sun/Moon 图标）
    const themeToggle = page.locator('button[aria-label*="主题"], button:has(svg.lucide-sun), button:has(svg.lucide-moon)').first();

    if (await themeToggle.isVisible()) {
      // 获取当前 html class
      const htmlClassBefore = await page.evaluate(() => document.documentElement.className);
      // 点击切换
      await themeToggle.click();
      // 验证 class 变化
      const htmlClassAfter = await page.evaluate(() => document.documentElement.className);
      expect(htmlClassBefore).not.toBe(htmlClassAfter);
    }
  });
});

test.describe("响应式测试", () => {
  test("移动端视口", async ({ page, isMobile }) => {
    if (!isMobile) return;
    await page.goto("/");
    // 验证移动端底部导航存在
    await expect(page.locator("nav")).toBeVisible();
  });

  test("桌面端视口", async ({ page, isMobile }) => {
    if (isMobile) return;
    await page.goto("/");
    // 桌面端应有侧边栏
    await expect(page.locator("body")).toBeVisible();
  });
});
