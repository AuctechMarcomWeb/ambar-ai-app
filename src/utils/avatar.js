/**
 * Avatar / profile image helpers.
 *
 * Backend `profilePhoto` me kabhi URL aata hai, kabhi purana invalid string
 * (jaise manually typed "dsfdsfdsf"). Sirf real image URIs ko render karo,
 * warna placeholder icon dikhao.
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
