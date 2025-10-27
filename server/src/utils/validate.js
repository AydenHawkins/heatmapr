// Email validation
const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

// Password validation: >= 8 characters, at least one letter and one number (allows specials)
const validatePassword = (password) =>
  /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password);

module.exports = {
  validateEmail,
  validatePassword,
};
