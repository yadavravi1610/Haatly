const NotFound = (req, res) => {
  res.status(404).json({ message: "Route not found", success: false });
};

module.exports = NotFound;
