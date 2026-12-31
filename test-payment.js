
const baseURL = "http://localhost:5000";
const origin = "http://localhost:3000";

const orderId = "6b340eba84c6c15982bece13";

// 1. Unauthorized request test
const unauthorizedResponse = await fetch(
  `${baseURL}/api/payments/initiate`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
    },
    body: JSON.stringify({ orderId }),
  }
);

console.log("Unauthorized Payment Status:", unauthorizedResponse.status);

// 2. Buyer login
const loginResponse = await fetch(
  `${baseURL}/api/auth/sign-in/email`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
    },
    body: JSON.stringify({
      email: "buyer@krishhaat.com",
      password: "Buyer123",
    }),
  }
);

const loginData = await loginResponse.json();

console.log("Buyer Login Status:", loginResponse.status);

if (!loginResponse.ok) {
  console.log(loginData);
  process.exit(1);
}

// 3. Extract login cookies
const cookies = loginResponse.headers
  .getSetCookie()
  .map((cookie) => cookie.split(";")[0])
  .join("; ");

// 4. Initiate payment with valid order ID
const paymentResponse = await fetch(
  `${baseURL}/api/payments/initiate`,
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      Cookie: cookies,
    },
    body: JSON.stringify({ orderId }),
  }
);

const paymentData = await paymentResponse.json();

console.log("Authenticated Payment Status:", paymentResponse.status);
console.log("Payment Response:", paymentData);
