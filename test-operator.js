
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

console.log("Operator Login:", loginResponse.status);

if (!loginResponse.ok) {
  console.log(loginData);
  process.exit(1);
}

const cookies = loginResponse.headers
  .getSetCookie()
  .map((cookie) => cookie.split(";")[0])
  .join("; ");

console.log("Role:", loginData.user.role);
console.log("Verified:", loginData.user.isVerified);

const response = await fetch("http://localhost:5000/api/operator", {
  headers: {
    Origin: "http://localhost:3000",
    Cookie: cookies,
  },
});

const result = await response.json();

console.log("Operator Access:", response.status);
console.log("Response:", result);
