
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

// Get active crops
const cropResponse = await fetch("http://localhost:5000/api/crops");
const cropData = await cropResponse.json();

const banana = cropData.crops.find((crop) => crop.name === "Potato");

if (!banana) {
  console.log("Banana crop not found!");
  process.exit(1);
}

// Create harvest batch
const batchResponse = await fetch("http://localhost:5000/api/batches", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Origin: "http://localhost:3000",
    Cookie: cookies,
  },
  body: JSON.stringify({
    cropId: banana._id,
    title: "Fresh Potato Harvest - January 2027",
    description: "Fresh potatoes directly from our local farm.",
    district: "Dhaka",
    harvestDate: "2027-01-15",
    totalKg: 100,
    pricePerKg: 80,
    minOrderKg: 5,
    deliveryCharge: 50,
  }),
});

const batchData = await batchResponse.json();

console.log("Batch Creation Status:", batchResponse.status);
console.log("Batch Response:", batchData);
