import { watch, services } from '../services';
import { viewKind, type Behavior } from './common';

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * The root of a view of the app: decides what to show from who is signed in. While MusicKit
 * starts (or a sign-in runs) a spinner; signed out, the login screen; signed in, the shell.
 */
export const app = {
  create() {
    this.inherited(arguments);
    watch(this, services.auth, ['authorized', 'loading'], () => this.route());
    this.route();
  },

  route() {
    const auth = services.auth;
    this.setMode(auth.loading ? 'loading' : auth.authorized ? 'shell' : 'login');
  },

  modeChanged(_previous: string, mode: string) {
    const stage = this.$.stage!;
    stage.destroyComponents();
    stage.createComponent({ kind: viewKind(this.skin, capitalize(mode)) }, { owner: this });
  },
} satisfies Behavior;

export const login = {
  create() {
    this.inherited(arguments);
    watch(this, services.auth, 'error', () => this.showError());
    this.showError();
  },

  showError() {
    const error = services.auth.error;
    this.$.error!.setContent(error ?? '');
    this.$.error!.setShowing(Boolean(error));
  },

  signIn() {
    void services.auth.login();
  },
} satisfies Behavior;
