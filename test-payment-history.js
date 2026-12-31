
const baseURL = "http://localhost:5000";
const origin = "http://localhost:3000";

const accounts = [
  {
    role: "Buyer",
    email: "buyer@krishhaat.com",
    password: "Buyer123",
    endpoint: "/api/payments/my-payments",
  },
  {
    role: "Operator",
    email: "operator@krishhaat.com",
    password: "Operator123",
    endpoint: "/api/payments/operator-payments",
  },
  {
    role: "Admin",
    email: "admin@krishhaat.com",
    password: "Admin123",
    endpoint: "/api/payments/admin-payments",
  },
];

for (const account of accounts) {
  const loginResponse = await fetch(
    `${baseURL}/api/auth/sign-in/email`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
      },
      body: JSON.stringify({
        email: account.email,
        password: account.password,
      }),
    }
  );

  console.log(`\n${account.role} Login:`, loginResponse.status);

  if (!loginResponse.ok) {
    console.log(await loginResponse.json());
    continue;
  }

  const cookies = loginResponse.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

  const response = await fetch(
    `${baseURL}${account.endpoint}`,
    {
      headers: {
        Origin: origin,
        Cookie: cookies,
      },
    }
  );

  const data = await response.json();

  console.log(`${account.role} Payment History:`, response.status);
  console.log("Total Payments:", data.pagination?.total);
  console.log("Response:", data);
}
