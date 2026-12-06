export const SPLURGE_CATEGORY = "Splurge";

export const CATEGORIES: Record<string, string[]> = {
  Accommodation: ["Rent", "Maintenance", "Electricity", "Laundry", "General"],
  Food: ["Canteen", "Restaurants", "Groceries", "Snacks", "Meat", "General"],
  Transport: ["Metro", "Bus", "Auto", "Fuel", "Rapido/Uber", "General"],
  Bills: ["Mobile Recharge", "Internet", "OTT Subscriptions", "General"],
  Education: ["Books", "Stationery", "Lab Fees", "Online Courses", "General"],
  Personal: ["Shopping", "Clothes", "Haircut/Beard", "General"],
  Entertainment: ["Movies", "Cafés", "Trips", "Gaming", "Matches", "General"],
  Emergency: ["Medicine", "Hospital", "Unexpected", "General"],
  Fitness: ["Gym Membership", "Fitness Classes", "Supplements", "General"],
  Sports: [
    "Turf & Court Bookings",
    "Equipment & Gear",
    "Tournament & Match Fees",
    "Coaching & Training",
    "Club & Venue Memberships",
    "Other Sports",
    "General",
  ],
  [SPLURGE_CATEGORY]: ["Guilt-free", "Treat", "Impulse buy", "General"],
};

export const CATEGORY_NAMES = Object.keys(CATEGORIES);
