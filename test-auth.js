
const loginResponse = await fetch(
  "http://localhost:5000/api/auth/sign-in/email",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
    },
    body: JSON.stringify({
      email: "testuser@example.com",
      password: "TestUser123",
    }),
  }
);

const loginData = await loginResponse.json();

if (!loginResponse.ok) {
  console.log("Login failed:", loginData);
  process.exit(1);
}

const cookies = loginResponse.headers
  .getSetCookie()
  .map((cookie) => cookie.split(";")[0])
  .join("; ");

console.log("Login Status:", loginResponse.status);
console.log("Logged in as:", loginData.user.role);

const routes = [
  { path: "/api/user", expected: 200 },
  { path: "/api/operator", expected: 403 },
  { path: "/api/admin", expected: 403 },
];

for (const route of routes) {
  const response = await fetch(
    `http://localhost:5000${route.path}`,
    {
      headers: {
        Cookie: cookies,
        Origin: "http://localhost:3000",
      },
    }
  );

  const data = await response.json();

  console.log(
    `${route.path} | Status: ${response.status} | Expected: ${route.expected}`,
    response.status === route.expected ? "PASS" : "FAIL"
  );

  console.log("Response:", data.message);
}
