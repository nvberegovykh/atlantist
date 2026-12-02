'use strict';

const fs = require('node:fs');
const path = require('node:path');

describe('guest workspace entry', () => {
  const login = fs.readFileSync(path.join(__dirname, '../../../public/login.html'), 'utf8');

  test('offers a guest path to the real application', () => {
    expect(login).toContain('id="guest-btn"');
    expect(login).toContain('continueAsGuest()');
    expect(login).toContain("fetch('/api/auth/init'");
    expect(login).toContain("window.location.replace('/app?guest=1')");
  });

  test('explains that guest projects are browser-session scoped', () => {
    expect(login).toContain('Guest projects are tied to this browser session');
  });
});
