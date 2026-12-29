const HOST = "https://res.cloudinary.com/";

const isOurs = (link) => link.startsWith(HOST);

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Copies an image from any address to our Cloudinary account and gives its new address. The
// same product and name always get the same place, so running it twice makes no second copy.
const copyImage = async (link, { id, category, title }, name) => {
  if (isOurs(link)) return link;
  const { v2: cloudinary } = require("cloudinary"); // reads CLOUDINARY_URL from .env
  const { secure_url: address } = await cloudinary.uploader.upload(link, {
    public_id: `haatly/products/${slug(category)}/${slug(title)}-${id.slice(-6)}/${name}`, // some titles differ only in signs,
    timeout: 60000,
  });
  return address;
};

module.exports = { copyImage, isOurs };
