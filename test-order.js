
const loginResponse = await fetch(
  "http://localhost:5000/api/auth/sign-in/email",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
    },
    body: JSON.stringify({
      email: "buyer@krishhaat.com",
      password: "Buyer123",
    }),
  }
);

const loginData = await loginResponse.json();

if (!loginResponse.ok) {
  console.log("Buyer Login Failed:", loginData);
  process.exit(1);
}

const cookies = loginResponse.headers
  .getSetCookie()
  .map((cookie) => cookie.split(";")[0])
  .join("; ");

const response = await fetch("http://localhost:5000/api/orders", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Origin: "http://localhost:3000",
    Cookie: cookies,
  },
  body: JSON.stringify({
    batchId: "6b340e77a8068b8dcf2ec920",
    quantityKg: 10,
    buyerPhone: "01800000000",
    deliveryAddress: "House 10, Road 5, Mohammadpur",
    deliveryDistrict: "Dhaka",
  }),
});

const data = await response.json();

console.log("Order Creation Status:", response.status);
console.log("Order Response:", data);
