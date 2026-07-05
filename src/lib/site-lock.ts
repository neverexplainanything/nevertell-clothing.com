// Shared between the proxy (which validates it) and the /locked gate page (which
// sets it). Kept dependency-free so it's safe to import from either the edge
// runtime or the client bundle.

// Cookie holding the unlock token issued by unlock_site() once the shared site
// password is verified. The proxy checks it against the current token via the
// site_gate RPC on every non-exempt request.
export const SITE_ACCESS_COOKIE = 'nt_site_access'

// Copy shown on the /locked gate when the admin hasn't set custom text. Also
// used as the placeholder in the admin editor so the defaults are discoverable.
export const DEFAULT_LOCK_HEADING = 'This site is private'
export const DEFAULT_LOCK_MESSAGE = 'Enter the password to continue.'
