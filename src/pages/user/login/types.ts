export type AuthStep =
  | 'account'
  | 'email_check'
  | 'tfa_check'
  | 'passkey_check';

export type VerifySession = {
  username: string;
  secret: string;
  emailHint?: string;
  passkeyOptions?: API.PublicKeyCredentialRequestOptionsJSON;
  /** Available methods in the user's preferred order */
  tfaMethods?: API.TfaMethod[];
};

export type TfaAlternative = {
  method: API.TfaMethod;
  label: string;
  onClick: () => void;
};
