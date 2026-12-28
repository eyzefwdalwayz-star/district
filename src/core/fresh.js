// Adds this build's number to a file's address, so a browser never mixes files of two versions.
export const fresh = url => `${url}?v=${globalThis.BUILD ?? 0}`;
