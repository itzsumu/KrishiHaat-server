
const response = await fetch(
  "http://localhost:5000/api/auth/sign-up/email",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
    },
    body: JSON.stringify({
      name: "KrishiHaat Buyer",
      email: "buyer@krishhaat.com",
      password: "Buyer123",
      phone: "01800000000",
      district: "Dhaka",
    }),
  }
);

const data = await response.json();

console.log("Buyer Registration:", response.status);
console.log("Response:", data);
