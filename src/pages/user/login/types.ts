export type AuthStep =
  | 'account'
  | 'email_check'
  | 'tfa_check'
  | 'passkey_check'
  | 'enforce_tfa_setup';

export type VerifySession = {
  username: string;
  secret: string;
  emailHint?: string;
  passkeyOptions?: API.PublicKeyCredentialRequestOptionsJSON;
  /** Available methods in the user's preferred order */
  tfaMethods?: API.TfaMethod[];
  tfaSetupSecret?: string;
  tfaSetupOtpauthUrl?: string;
};

export type TfaAlternative = {
  method: API.TfaMethod;
  label: string;
  onClick: () => void;
};
