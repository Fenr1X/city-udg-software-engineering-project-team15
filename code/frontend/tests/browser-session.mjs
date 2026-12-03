// sessionStorage is scoped to a tab and is not included in Playwright storageState.
// Seed once per tab so navigation/reload cannot resurrect a logged-out session.
export async function authenticateContext(context, origin, token, userId) {
  await context.addInitScript(({ origin, token, userId }) => {
    if (location.origin !== origin || sessionStorage.getItem('__E2E_AUTH_INITIALIZED')) return
    sessionStorage.setItem('__E2E_AUTH_INITIALIZED', '1')
    sessionStorage.setItem('AUTH_TOKEN', token)
    sessionStorage.setItem('AUTH_USER_ID', userId)
  }, { origin, token, userId })
}
