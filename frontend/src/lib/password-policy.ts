/** The password rule of the server (8 to 128 characters); the forms check it before sending. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** Both fields are filled and equal, and the password has an allowed length. */
export const isNewPasswordValid = (password: string, confirm: string) =>
  password.length >= PASSWORD_MIN && password.length <= PASSWORD_MAX && password === confirm;
