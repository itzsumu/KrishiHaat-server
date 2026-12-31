
const response = await fetch("http://localhost:5000/api/crops");

const data = await response.json();

console.log("Status:", response.status);
console.log("Total Active Crops:", data.total);

console.log("\nCrop List:");

data.crops.forEach((crop, index) => {
  console.log(
    `${index + 1}. ${crop.name} | ${crop.category} | Active: ${crop.isActive}`
  );
});
