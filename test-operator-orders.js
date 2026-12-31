
const loginResponse = await fetch(
  "http://localhost:5000/api/auth/sign-in/email",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
    },
    body: JSON.stringify({
      email: "operator@krishhaat.com",
      password: "Operator123",
    }),
  }
);

const loginData = await loginResponse.json();

if (!loginResponse.ok) {
  console.log("Login Failed:", loginData);
  process.exit(1);
}

const cookies = loginResponse.headers
  .getSetCookie()
  .map((cookie) => cookie.split(";")[0])
  .join("; ");

const response = await fetch(
  "http://localhost:5000/api/orders/operator-orders",
  {
    headers: {
      Origin: "http://localhost:3000",
      Cookie: cookies,
    },
  }
);

const data = await response.json();

console.log("Operator Orders Status:", response.status);
console.log("Total Orders:", data.total);
console.log("Orders:", data.orders);
