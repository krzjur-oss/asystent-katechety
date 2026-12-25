import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  APP_VERSION,
  CHANGELOG,
  compareVersions,
  getChangesSince,
  hasBeenUpdatedSince,
} from '../src/data/appVersion.ts';

test('package.json, APP_VERSION oraz pierwszy wpis CHANGELOG są zsynchronizowane', () => {
  const pkg = JSON.parse(
    fs.readFileSync(path.resolve('package.json'), 'utf-8')
  ) as { version: string };
  assert.equal(pkg.version, APP_VERSION);
  assert.ok(CHANGELOG.length > 0);
  assert.equal(CHANGELOG[0].version, APP_VERSION);

  const changelogMd = fs.readFileSync(path.resolve('CHANGELOG.md'), 'utf-8');
  assert.ok(
    changelogMd.includes(`## [${APP_VERSION}]`),
    `CHANGELOG.md powinien zawierać sekcję ## [${APP_VERSION}]`
  );
});

test('compareVersions poprawnie porównuje wersje SemVer i prefiks v', () => {
  assert.equal(compareVersions('1.3.0', '1.4.0'), -1);
  assert.equal(compareVersions('1.4.0', '1.4.0'), 0);
  assert.equal(compareVersions('v1.4.0', '1.4.0'), 0);
  assert.equal(compareVersions('1.10.0', '1.9.9'), 1);
  assert.equal(compareVersions('2.0.0', '1.99.99'), 1);
  assert.equal(compareVersions('1.4.1', '1.4.0'), 1);
});

test('hasBeenUpdatedSince nie pokazuje fałszywego banera przy pierwszym uruchomieniu', () => {
  assert.equal(hasBeenUpdatedSince(null, '1.5.0'), false);
  assert.equal(hasBeenUpdatedSince(undefined, '1.5.0'), false);
  assert.equal(hasBeenUpdatedSince('', '1.5.0'), false);
  assert.equal(hasBeenUpdatedSince('   ', '1.5.0'), false);
  assert.equal(hasBeenUpdatedSince('1.5.0', '1.5.0'), false);
  assert.equal(hasBeenUpdatedSince('1.6.0', '1.5.0'), false);
  assert.equal(hasBeenUpdatedSince('1.4.0', '1.5.0'), true);
  assert.equal(hasBeenUpdatedSince('1.0.0', '1.5.0'), true);
});

test('getChangesSince zwraca wyłącznie wpisy nowsze niż podana wersja', () => {
  assert.deepEqual(
    getChangesSince('1.4.0').map((e) => e.version),
    ['1.5.0']
  );
  assert.deepEqual(
    getChangesSince('1.3.0').map((e) => e.version),
    ['1.5.0', '1.4.0']
  );
  assert.deepEqual(getChangesSince('1.5.0'), []);
  assert.equal(getChangesSince(null).length, CHANGELOG.length);
});
