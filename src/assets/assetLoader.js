// External assets are intentionally not loaded at runtime.
// The listed pages were verified, but this environment could not prove or
// persistently download each GLB and inspect its final scene bounds.
export const ASSET_LIMITATIONS = Object.freeze({
  externalAssets: [],
  reason: 'No unverified external URLs or license claims are used; environment geometry is procedural.'
});
