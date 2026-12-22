/**
 * MusicKit singleton initialiser.
 *
 * The Apple Music developer token comes from the environment, not the source: put it in
 * `.env.local` as VITE_MUSICKIT_DEV_TOKEN (see `.env.example`). Generate one at
 * https://developer.apple.com/documentation/applemusicapi/generating_developer_tokens
 * Tokens are JWTs signed with your MusicKit private key and expire after at most 6 months.
 */

const DEV_TOKEN = import.meta.env.VITE_MUSICKIT_DEV_TOKEN as string | undefined;

let _instance: MusicKit.MusicKitInstance | null = null;

export async function getMusicKit(): Promise<MusicKit.MusicKitInstance> {
  if (_instance) return _instance;

  if (!DEV_TOKEN) {
    throw new Error('No Apple Music developer token. Set VITE_MUSICKIT_DEV_TOKEN in .env.local (see .env.example).');
  }

  // MusicKit JS loads asynchronously via CDN script tag.
  // Wait for it to be available on window before configuring.
  await waitForMusicKit();

  _instance = window.MusicKit.configure({
    developerToken: DEV_TOKEN,
    app: {
      name: 'Jukie',
      build: '0.1.0',
      version: '0.1.0',
    },
  });

  return _instance;
}

export async function getStorefront(mk: MusicKit.MusicKitInstance): Promise<string> {
  try {
    const res = await mk.api.music('/v1/me/storefront') as { data: { data: Array<{ id: string }> } };
    return res.data?.data?.[0]?.id ?? 'us';
  } catch {
    return 'us';
  }
}

function waitForMusicKit(timeout = 10_000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window.MusicKit !== 'undefined') {
      resolve();
      return;
    }
    const deadline = Date.now() + timeout;
    const interval = setInterval(() => {
      if (typeof window.MusicKit !== 'undefined') {
        clearInterval(interval);
        resolve();
      } else if (Date.now() > deadline) {
        clearInterval(interval);
        reject(new Error('MusicKit JS did not load within timeout. Check your network or CDN script tag.'));
      }
    }, 50);
  });
}
