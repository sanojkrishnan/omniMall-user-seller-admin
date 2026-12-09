import * as Yup from "yup";

/* ---------- helpers ---------- */
const EXPIRY_FORMAT = /^(0[1-9]|1[0-2])\/\d{2}$/;

// Luhn check for card numbers
const luhn = (num) => {
  let sum = 0;
  let alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = Number(num[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
};

// "MM/YY" is valid through the end of that month
const isExpired = (expiry) => {
  const [mm, yy] = expiry.split("/").map(Number);
  const now = new Date();
  const year = 2000 + yy;
  return (
    year < now.getFullYear() ||
    (year === now.getFullYear() && mm < now.getMonth() + 1)
  );
};

/* ---------- single fields ---------- */
export const cardNumberSchema = Yup.string()
  .required("Enter the card number")
  .test("card-number", "Enter a valid card number", (v) => {
    const digits = (v || "").replace(/[\s-]/g, "");
    return /^\d{13,19}$/.test(digits) && luhn(digits);
  });

// create: valid MM/YY and not in the past
export const expirySchema = Yup.string()
  .required("Enter the expiry date")
  .test("expiry", "Enter a valid future date (MM/YY)", (v) => {
    const match = EXPIRY_FORMAT.exec(v || "");
    return !!match && !isExpired(v);
  });

// edit: format only, so an expired card can still be renamed
// (the backend rejects a changed expiry that is in the past)
export const expiryEditSchema = Yup.string()
  .required("Enter the expiry date")
  .matches(EXPIRY_FORMAT, "Enter the expiry as MM/YY");

export const nameOnCardSchema = Yup.string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(60, "Name must be under 60 characters")
  .required("Enter the name on the card");

export const phoneSchema = Yup.string()
  .trim()
  .matches(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
  .required("Enter the mobile number");

/* ---------- UPI ---------- */
export const upiSchema = Yup.object({
  upiId: Yup.string()
    .trim()
    .matches(
      /^[\w.-]{2,256}@[a-zA-Z]{2,64}$/,
      "Enter a valid UPI ID, e.g. name@bank",
    )
    .required("Enter the UPI ID"),
  nickname: Yup.string().trim().max(30, "Keep it under 30 characters"),
  isDefault: Yup.boolean(),
});

/* ---------- cards ---------- */
export const cardEditSchema = Yup.object({
  nameOnCard: nameOnCardSchema,
  expiry: expiryEditSchema,
  isDefault: Yup.boolean(),
});

export const cardCreateSchema = Yup.object({
  cardNumber: cardNumberSchema,
  nameOnCard: nameOnCardSchema,
  expiry: expirySchema,
  isDefault: Yup.boolean(),
});

/* ---------- wallets ---------- */
export const walletCreateSchema = Yup.object({
  provider: Yup.string().required("Select a wallet"),
  phone: phoneSchema,
  isDefault: Yup.boolean(),
});

export const walletEditSchema = Yup.object({
  phone: phoneSchema,
  isDefault: Yup.boolean(),
});

/* ---------- net banking ---------- */
export const bankSchema = Yup.object({
  bank: Yup.string().required("Select a bank"),
  isDefault: Yup.boolean(),
});
