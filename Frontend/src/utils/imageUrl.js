const UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?!f_auto)/;

// Asks Cloudinary for the image in the size it is shown (twice that, for sharp screens) and in
// the smallest format the browser knows. Images from other places stay as they are.
export const imageUrl = (link, shownWidth) => link?.replace(UPLOAD, `$1f_auto,q_auto,c_limit,w_${shownWidth * 2}/`);

// Only a few sizes, because Cloudinary makes and keeps every size once
export const SMALL = 100;
export const CARD = 200;
export const LARGE = 500;
