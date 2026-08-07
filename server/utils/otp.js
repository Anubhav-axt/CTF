const bcrypt = require("./bcrypt");

const createOtp = () => String(Math.floor(100000 + Math.random() * 900000));

const hashOtp = (otp) => bcrypt.hash(otp, 10);

const compareOtp = (otp, hash) => bcrypt.compare(otp, hash);

const otpExpiry = () => new Date(Date.now() + 10 * 60 * 1000);

module.exports = {
  createOtp,
  hashOtp,
  compareOtp,
  otpExpiry
};
