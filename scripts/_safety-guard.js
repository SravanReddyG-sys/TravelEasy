/**
 * Safety guard for live-API scripts that seed or mutate TravelEasy databases.
 * Prevents accidental test/dummy data injection into the main databases.
 */
function requireMutatingConfirmation(scriptName) {
  const confirmed =
    process.argv.includes('--confirm-live') ||
    process.env.TRAVELEASY_ALLOW_MUTATING_SCRIPTS === 'true';

  if (!confirmed) {
    console.error(
      `[BLOCKED] ${scriptName} mutates databases via live API endpoints.\n` +
      `To prevent dummy/test data from altering main databases, pass --confirm-live ` +
      `or set TRAVELEASY_ALLOW_MUTATING_SCRIPTS=true (recommended only against *_test_db).`
    );
    process.exit(1);
  }
}

module.exports = { requireMutatingConfirmation };
