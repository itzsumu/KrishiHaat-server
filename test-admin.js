
const loginResponse = await fetch(
  "http://localhost:5000/api/auth/sign-in/email",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3000",
    },
    body: JSON.stringify({
      email: "admin@krishhaat.com",
      password: "Admin123",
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

console.log("Admin Login:", loginResponse.status);

// Get all crops
const listResponse = await fetch(
  "http://localhost:5000/api/crops/admin/all",
  {
    headers: { Cookie: cookies },
  }
);

const listData = await listResponse.json();

console.log("Admin Crop List:", listResponse.status);
console.log("Total Crops:", listData.total);

const mango = listData.crops.find(
  (crop) => crop.name === "Mango"
);

if (!mango) {
  console.log("Mango not found!");
  process.exit(1);
}

// Update Mango description
const updateResponse = await fetch(
  `http://localhost:5000/api/crops/${mango._id}`,
  {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookies,
    },
    body: JSON.stringify({
      description: "Premium fresh mango harvested from Bangladesh farms.",
    }),
  }
);

console.log("\nUpdate Status:", updateResponse.status);
console.log("Update Response:", await updateResponse.json());

// Deactivate Mango
const deactivateResponse = await fetch(
  `http://localhost:5000/api/crops/${mango._id}`,
  {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookies,
    },
    body: JSON.stringify({
      isActive: false,
    }),
  }
);

console.log("\nDeactivate Status:", deactivateResponse.status);
console.log("Deactivate Response:", await deactivateResponse.json());

// Check public list
const publicResponse = await fetch(
  "http://localhost:5000/api/crops"
);

const publicData = await publicResponse.json();

console.log("\nPublic Active Crops:", publicData.total);
console.log(
  "Mango visible publicly:",
  publicData.crops.some((crop) => crop.name === "Mango")
);
