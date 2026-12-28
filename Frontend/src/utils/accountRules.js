// The backend checks the same things again
export const accountRules = {
  name: [/\S/, 'Enter your name.'],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
  mobile: [/^([6-9][0-9]{9})?$/, 'Enter a 10-digit mobile number, or leave this empty.'],
  password: [/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{6,}$/, 'Use at least 6 characters with a capital letter and a symbol.'],
};

// The mistakes in a form, by field
export const findMistakes = (values) => Object.fromEntries(
  Object.entries(values)
    .filter(([name, value]) => !accountRules[name][0].test(value))
    .map(([name]) => [name, accountRules[name][1]]));
