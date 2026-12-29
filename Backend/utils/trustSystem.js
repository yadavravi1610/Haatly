const tls = require("tls");

// An antivirus such as Norton checks connections by putting its own certificate on them.
// Windows trusts that certificate but Node does not, so the ones Windows trusts are added.
// Certificates are still checked. Older versions of Node (hosting) do not have this and
// do not need it.
if (tls.setDefaultCACertificates) {
  tls.setDefaultCACertificates([...tls.getCACertificates("default"), ...tls.getCACertificates("system")]);
}
