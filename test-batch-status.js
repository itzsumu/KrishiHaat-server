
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

const batchId = "6b33df017b7dbb6b854d30f9";

const response = await fetch(
  `http://localhost:5000/api/batches/${batchId}/status`,
  {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
      Cookie: cookies,
    },
    body: JSON.stringify({
      status: "delivered",
    }),
  }
);

const data = await response.json();

console.log("Status Update:", response.status);
console.log("Response:", data);
