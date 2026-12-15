/**
 * Avatar / profile image helpers.
 *
 * Backend `profilePhoto` is sometimes a URL, sometimes an old invalid string
 * (e.g. manually typed "dsfdsfdsf"). Render only real image URIs,
 * otherwise show a placeholder icon.
 */

const IMAGE_URI_PREFIXES = [
  'http://',
  'https://',
  'file://',
  'content://',
  'ph://',
  'assets-library://',
  'data:image/',
];

export const isValidImageUri = value =>
  typeof value === 'string' &&
  IMAGE_URI_PREFIXES.some(prefix =>
    value.trim().toLowerCase().startsWith(prefix),
  );

/**
 * User object se pehla valid avatar URI nikalo.
 * @param {object} user
 * @returns {string|null}
 */
export const getUserAvatarUri = user => {
  if (!user) return null;

  const candidates = [user.profilePhoto, user.avatar, user.profileImage];

  for (const candidate of candidates) {
    if (isValidImageUri(candidate)) return candidate.trim();
  }

  return null;
};
