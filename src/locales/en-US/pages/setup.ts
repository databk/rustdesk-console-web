export default {
  'pages.setup.title': 'Set up RustDesk Console',
  'pages.setup.subtitle':
    'Create the first administrator account to finish initializing the console.',
  'pages.setup.notice':
    'This page works only before an administrator exists. Complete setup promptly and do not expose the console to the internet until it is finished.',
  'pages.setup.username': 'Username',
  'pages.setup.username.required': 'Please enter a username',
  'pages.setup.username.tooShort':
    'Username must be at least {count} characters',
  'pages.setup.username.tooLong': 'Username must be 64 characters or fewer',
  'pages.setup.displayName': 'Display name (optional)',
  'pages.setup.email': 'Email (optional)',
  'pages.setup.email.invalid': 'Please enter a valid email address',
  'pages.setup.password': 'Password',
  'pages.setup.password.required': 'Please enter a password',
  'pages.setup.password.tooShort':
    'Password must be at least {count} characters',
  'pages.setup.confirmPassword': 'Confirm password',
  'pages.setup.confirmPassword.required': 'Please confirm the password',
  'pages.setup.passwordMismatch': 'The two passwords do not match',
  'pages.setup.submit': 'Create administrator',
  'pages.setup.success': 'Administrator created. Welcome!',
  'pages.setup.failed': 'Failed to initialize the console',
  'pages.setup.loginFailed':
    'The account was created, but automatic sign-in failed. Please sign in manually.',
  'pages.setup.alreadyInitialized':
    'This console is already initialized. Please sign in.',
  'pages.login.setupRequired': 'This console has not been initialized yet.',
  'pages.login.setupCheckFailed':
    'Could not verify whether the console has been initialized.',
  'pages.login.setupLink': 'Create the first administrator',
};
