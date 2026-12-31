
const publicResponse = await fetch("http://localhost:5000/api/batches");
const publicData = await publicResponse.json();

console.log("Public Batch List:", publicResponse.status);
console.log("Total Public Batches:", publicData.total);

// Operator login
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

const myResponse = await fetch(
  "http://localhost:5000/api/batches/my-batches",
  {
    headers: {
      Origin: "http://localhost:3000",
      Cookie: cookies,
    },
  }
);

const myData = await myResponse.json();

console.log("My Batches Status:", myResponse.status);
console.log("My Batch Count:", myData.total);
console.log("My Batches:", myData.batches);
