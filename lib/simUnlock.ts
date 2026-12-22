// A per-device unlock for the internal rows on the public simulator, for when the owner opens
// it outside the Krest Marketing App, where there is no sign-in. Only the hash of the key is
// kept here. To revoke every unlocked device, replace the hash.
export const SIM_COOKIE = "ft_sim_internal";
const KEY_SHA256 = "19adbaedd37048e77a1889e23292588516581a21c41f76f35e32e6bc44228d3d";

export async function isSimKey(key: string | null | undefined): Promise<boolean> {
  if (!key) return false;
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("") === KEY_SHA256;
}
