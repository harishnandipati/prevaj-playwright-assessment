import { test, expect } from '../src/fixtures/loginFixture';
import { user } from '../src/testData';

const loginCases = [
  { username: 'practice', outcome: 'success' },
  { username: 'locked_user', outcome: 'locked' },
  { username: 'wrong_user', outcome: 'invalid' },
] as const;

for (const { username, outcome } of loginCases) {
  test(`login with ${username} shows the ${outcome} result`, async ({ loginPage }) => {
    await loginPage.login(username, user.password);

    switch (outcome) {
      case 'success':
        await expect(loginPage.welcomeMessage).toHaveText(
          'Welcome, Practice User! You are logged in.',
        );
        break;
      case 'locked':
        await expect(loginPage.errorMessage).toBeVisible();
        await expect(loginPage.errorMessage).toContainText(/locked/i);
        break;
      case 'invalid':
        await expect(loginPage.errorMessage).toBeVisible();
        await expect(loginPage.errorMessage).toContainText(/invalid|credential/i);
        break;
    }
  });
}
