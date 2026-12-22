import { kind, type Component } from '@duyojs/duyo';

import { authorize, unauthorize } from '../api/auth';
import { getMusicKit } from '../api/musickit';

/**
 * AuthService: MusicKit authorization state (the old AuthStore).
 *
 *   authorized  whether the user is signed in
 *   loading     true during init and the sign-in flow
 *   error       any init or auth error message
 *   init()      configures MusicKit and follows its authorization status
 *   login()     opens Apple's sign-in popup
 *   logout()    clears the user session
 */
export interface AuthService extends Component {
  authorized: boolean;
  loading: boolean;
  error: string | null;
  init(): Promise<void>;
  login(): Promise<void>;
  logout(): Promise<void>;
}

kind({
  name: 'jukie.Auth',
  published: { authorized: false, loading: true, error: null },

  async init() {
    try {
      const mk = await getMusicKit();
      if (this.destroyed) return;
      this.setAuthorized(mk.isAuthorized);

      // Listen for auth state changes (e.g. token expiry)
      const onStatus = () => {
        if (!this.destroyed) this.setAuthorized(mk.isAuthorized);
      };
      mk.addEventListener('authorizationStatusDidChange', onStatus);
      this.onDestroy(() => mk.removeEventListener('authorizationStatusDidChange', onStatus));
    } catch (err) {
      if (!this.destroyed) this.setError((err as Error).message);
    } finally {
      if (!this.destroyed) this.setLoading(false);
    }
  },

  async login() {
    this.setLoading(true);
    this.setError(null);
    try {
      await authorize();
      if (!this.destroyed) this.setAuthorized(true);
    } catch (err) {
      if (!this.destroyed) this.setError((err as Error).message ?? 'Authorization failed');
    } finally {
      if (!this.destroyed) this.setLoading(false);
    }
  },

  async logout() {
    await unauthorize();
    if (!this.destroyed) this.setAuthorized(false);
  },
});
